(() => {
  'use strict';

  const defaults = Object.freeze({ goal: 20, retention: 0.9 });
  const memoryFields = ['stability', 'stabilityFast', 'difficulty', 'learningStep', 'scheduledDays', 'reps', 'lapses', 'state', 'due', 'lastReview'];
  let connection;

  function openDatabase() {
    if (connection) return connection;
    connection = new Promise((resolve, reject) => {
      const opening = indexedDB.open('lexi-local-vocabulary', 2);
      opening.onupgradeneeded = event => {
        const db = opening.result;
        const tx = opening.transaction;
        if (event.oldVersion === 0) {
          const cards = db.createObjectStore('cards', { keyPath: 'id' });
          cards.createIndex('deckWord', ['deck', 'wordKey'], { unique: true });
          const events = db.createObjectStore('events', { keyPath: 'id' });
          events.createIndex('cardId', 'cardId');
          db.createObjectStore('preferences');
        }
        const cards = tx.objectStore('cards'), events = tx.objectStore('events');
        cards.createIndex('due', 'schedule.due');
        if (event.oldVersion === 1) {
          Promise.all([resultOf(cards.getAll()), resultOf(events.getAll()), resultOf(tx.objectStore('preferences').get('settings'))])
            .then(([rows, history, settings]) => {
              for (const card of correctReadingGlosses(rows)) cards.put(card);
              for (const change of spreadLegacyFirstChecks(rows, history, settings || defaults)) {
                cards.put(change.card);
                events.put(change.event);
              }
            }).catch(() => tx.abort());
        }
      };
      opening.onsuccess = () => {
        const db = opening.result;
        db.onversionchange = () => { db.close(); connection = undefined; };
        db.onclose = () => { connection = undefined; };
        resolve(db);
      };
      opening.onerror = () => reject(opening.error);
    }).catch(error => { connection = undefined; throw error; });
    return connection;
  }

  function resultOf(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function transaction(stores, mode, action, badgeChange) {
    const db = await openDatabase();
    const tx = db.transaction(stores, mode);
    const finished = new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error('更改已取消。'));
    });
    const task = Promise.resolve().then(() => action(tx)).catch(error => {
      try { tx.abort(); } catch { /* IndexedDB may have already aborted the transaction. */ }
      throw error;
    });
    const [result] = await Promise.all([task, finished]);
    if (badgeChange && globalThis.LexStudyBadge) {
      const change = typeof badgeChange === 'function' ? badgeChange(result) : badgeChange;
      if (change) LexStudyBadge.changed(change);
    }
    return result;
  }

  function requiredText(value, name) {
    if (typeof value !== 'string' || !value.trim()) throw new Error(`请填写${name}。`);
    return value.trim();
  }

  function optionalText(value, name) {
    if (value == null) return '';
    if (typeof value !== 'string') throw new Error(`${name}须为文本。`);
    return value.trim();
  }

  function wordFields(input, deck) {
    if (!input || typeof input !== 'object') throw new Error('词条格式有误。');
    const result = {
      word: requiredText(input.word, '单词'),
      meaning: requiredText(input.meaning, '释义'),
      phonetic: optionalText(input.phonetic, '音标'),
      example: optionalText(input.example, '例句'),
      deck: requiredText(deck, '词库名'),
    };
    if (Object.hasOwn(input,'examples')) {
      result.examples = WordImporter.normalizeExamples(input.examples);
      if (!result.example && result.examples.length) result.example = result.examples[0].en;
    }
    return result;
  }

  function storedCard(card) { return { ...card, wordKey: card.word.toLowerCase() }; }
  function publicCard({ wordKey, ...card }) { return card; }

  function refreshPublishedVirtual(card, pack = globalThis.LexiChallengePack) {
    if (card?.word !== 'virtual' || card.deck !== '十年高考阅读进阶' || pack?.deck !== card.deck ||
        card.meaning !== 'adj. 实际上起作用的，虚的，实质的，有效的') return false;
    const published = pack.cards.find(entry => entry.word === 'virtual');
    const rows = globalThis.LexReadingExamples?.virtual;
    if (!published || !Array.isArray(rows) || rows.length !== 2 || card.phonetic !== published.phonetic ||
        (card.example && card.example !== rows[0].en)) return false;

    if (Object.hasOwn(card, 'examples')) {
      // A saved 2.9.0 export also has two explicit FLORES rows. Keep any change to
      // their text, order or credit, including a learner's deliberately empty list.
      const previous = [
        {en:rows[0].en, zh:rows[0].zh},
        {en:'Virtual team members often function as the point of contact for their immediate physical group.',
         zh:'虚拟团队成员经常担任所对应的线下团队的接洽点。'},
      ];
      const originalSource = rows[0].source;
      if (!Array.isArray(card.examples) || card.examples.length !== previous.length || !originalSource ||
          !card.examples.every((row,i) => {
            const source = row?.source;
            return row?.en === previous[i].en && row.zh === previous[i].zh && !row.usage &&
              source?.line === 664 + i && Object.keys(source).length === Object.keys(originalSource).length &&
              Object.keys(originalSource).every(k => k === 'line' || source[k] === originalSource[k]);
          })) return false;
      card.examples = WordImporter.normalizeExamples(rows);
    }
    card.meaning = published.meaning;
    card.example = published.example;
    return true;
  }

  function correctReadingGlosses(rows) {
    const corrections = new Map([
      ['stanza',['n. 演出期，(体育比赛的)局','n. 诗节；一首诗中相对独立的一组诗行。']],
      ['trailer',['n. 追踪者，拖车','n. 拖车；电影或节目的预告片。']],
      ['suite',['n. 随员，套房，(一)组，(一)套','n. 套房；成套的工具或软件；组曲。']],
    ]);
    return rows.filter(card => {
      if (refreshPublishedVirtual(card)) return true;
      const entry = corrections.get(card.word.toLowerCase());
      if (card.deck !== '十年高考阅读进阶' || !entry || card.meaning !== entry[0]) return false;
      card.meaning = entry[1];
      return true;
    });
  }

  function validRetention(value) { return Number.isFinite(value) && value >= 0.75 && value <= 0.97; }
  function validateSettings(input) {
    if (!input || !Number.isInteger(input.goal) || input.goal < 1 || input.goal > 200) throw new Error('每日新词数应为 1 至 200 之间的整数。');
    if (!validRetention(input.retention)) throw new Error('目标回忆率应为 75% 至 97%。');
    return { goal: input.goal, retention: input.retention };
  }

  function timestamp(value) { return Number.isSafeInteger(value) && Math.abs(value) <= 8.64e15; }
  function randomId() {
    if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), value => value.toString(16).padStart(2, '0')).join('');
  }

  function compareCards(a, b) { return a.created - b.created || a.id.localeCompare(b.id); }

  async function load() {
    const ticket = globalThis.LexStudyBadge?.reading();
    let data;
    try {
      data = await transaction(['cards', 'events', 'preferences'], 'readonly', async tx => {
        const [cards, events, settings, reviewTrail] = await Promise.all([
          resultOf(tx.objectStore('cards').getAll()),
          resultOf(tx.objectStore('events').getAll()),
          resultOf(tx.objectStore('preferences').get('settings')),
          resultOf(tx.objectStore('preferences').get('reviewTrail')),
        ]);
        return { cards: cards.map(publicCard).sort(compareCards), events: events.sort((a, b) => a.time - b.time),
          settings: settings || { ...defaults }, reviewTrail: reviewTrail || [] };
      });
      return data;
    } finally {
      globalThis.LexStudyBadge?.loaded(ticket, data);
    }
  }

  async function addWords(cards, rows, deck, knownWords) {
    if (!Array.isArray(rows)) throw new Error('词库内容应为词条列表。');
    const words = new Map();
    for (const row of rows) {
      const fields = wordFields(row, deck);
      refreshPublishedVirtual(fields);
      const key = fields.word.toLowerCase();
      if (!words.has(key)) words.set(key, fields);
    }
    const created = Date.now();
    const batch = randomId();
    const index = cards.index('deckWord');
    let added = 0;
    await Promise.all(Array.from(words.values(), async (fields, position) => {
      const wordKey = fields.word.toLowerCase();
      const alreadySaved = knownWords
        ? knownWords.has(wordKey)
        : (await resultOf(index.getKey([fields.deck, wordKey]))) !== undefined;
      if (alreadySaved) return;
      // Order the IDs of words created in the same millisecond by their original file order.
      const id = `${batch}-${String(position).padStart(8, '0')}`;
      await resultOf(cards.add(storedCard({ id, ...fields, schedule: null, created })));
      added++;
    }));
    return { added, skipped: rows.length - added };
  }

  function importCards(rows, deck) {
    return transaction(['cards'], 'readwrite', tx => addWords(tx.objectStore('cards'), rows, deck),
      result => result.added && {added: result.added});
  }

  function openChallengePack(pack) {
    const packId = 'gaokao-reading-beijing-v3';
    const deck = '十年高考阅读进阶';
    const revision = pack?.resourceRevision ?? 1;
    const fields = ['meaning','phonetic','example'];
    return transaction(['cards', 'preferences'], 'readwrite', async tx => {
      const prefs = tx.objectStore('preferences');
      const cards = tx.objectStore('cards');
      if (pack?.id !== packId || pack.deck !== deck || !Array.isArray(pack.cards) || !pack.cards.length ||
          pack.count !== pack.cards.length || !Number.isSafeInteger(revision) || revision < 1) {
        throw new Error('内置高考词库数据不完整。');
      }
      const savedVirtual = await resultOf(cards.index('deckWord').get([deck, 'virtual']));
      if (refreshPublishedVirtual(savedVirtual, pack)) await resultOf(cards.put(savedVirtual));
      const [seeded, priorRevision, home] = await Promise.all([resultOf(prefs.get(packId)),
        resultOf(prefs.get(packId + ':revision')), resultOf(prefs.get('homeDeck'))]);
      if (seeded && priorRevision >= revision) return home ?? deck;
      // The previous publisher's text lets updates preserve each locally edited field.
      const previous = new Map(priorRevision ? await resultOf(prefs.get(packId + ':originals')) : []);
      const originals = new Map(previous);
      const additions = [];
      let selectedDeck = home ?? deck;
      const [from15, from14] = !seeded ? await Promise.all([
        resultOf(prefs.get('gaokao-reading-exams-expanded-v2')),
        resultOf(prefs.get('gaokao-reading-exams-2017-2026-v1'))
      ]) : [];
      const skip = from15 ? pack.baseCount : from14 ? 1654 : 0;
      const existing = !seeded || priorRevision ? await resultOf(cards.index('deckWord').getAll(IDBKeyRange.bound([deck],[deck,[]]))) : [];
      const local = new Map(existing.map(card => [card.wordKey,card]));
      for (const [index, entry] of pack.cards.entries()) {
        const word = wordFields(entry,deck), key = word.word.toLowerCase();
        const next = fields.map(field => word[field]);
        const old = previous.get(key);
        originals.set(key,next);
        if (!seeded ? index >= skip : priorRevision && !old) {
          if (!local.has(key)) additions.push(entry);
          continue;
        }
        const card = local.get(key);
        if (!old || !card) continue;
        let changed = false;
        fields.forEach((field,i) => {
          if (field === 'example' && Array.isArray(card.examples)) return;
          if (card[field] === old[i] && next[i] !== old[i]) {
            card[field] = next[i];
            changed = true;
          }
        });
        if (changed) cards.put(card);
      }
      if (additions.length) await addWords(cards, additions, deck, new Set(local.keys()));
      if (!seeded && !from15 && !from14) {
        selectedDeck = deck;
        prefs.put(deck,'homeDeck');
      }
      prefs.put(true,packId);
      prefs.put([...originals],packId + ':originals');
      prefs.put(revision,packId + ':revision');
      return selectedDeck;
    }, true);
  }

  function saveHomeDeck(deck) {
    return transaction(['preferences'], 'readwrite', tx => resultOf(tx.objectStore('preferences').put(deck, 'homeDeck')));
  }

  async function updateCard(input) {
    const fields = wordFields(input, input?.deck);
    const id = requiredText(input.id, '词条编号');
    return transaction(['cards'], 'readwrite', async tx => {
      const cards = tx.objectStore('cards');
      const [existing, match] = await Promise.all([
        resultOf(cards.get(id)),
        resultOf(cards.index('deckWord').getKey([fields.deck, fields.word.toLowerCase()])),
      ]);
      if (!existing) throw new Error('该词条已被删除。');
      if (match !== undefined && match !== id) throw new Error('这个词库已经有相同的单词。');
      const updated = storedCard({ ...existing, ...fields });
      await resultOf(cards.put(updated));
      return publicCard(updated);
    });
  }

  function deleteCard(id) {
    let change;
    return transaction(['cards', 'events', 'preferences'], 'readwrite', async tx => {
      const cards = tx.objectStore('cards');
      const events = tx.objectStore('events');
      const [card, history] = await Promise.all([resultOf(cards.get(id)), resultOf(events.index('cardId').getAll(id))]);
      await Promise.all([resultOf(cards.delete(id)), ...history.map(event => resultOf(events.delete(event.id)))]);
      await forgetReview(tx, entry => entry.cardId === id);
      const removeFirst = history.filter(event => event.first).map(event => event.time);
      if (card?.familiarLearnedAt != null) removeFirst.push(card.familiarLearnedAt);
      change = {from: card && !card.familiar ? card.schedule?.due ?? null : undefined, to:undefined, removeFirst};
    }, () => change);
  }

  function equalSchedule(actual, expected) {
    if (actual == null || expected == null) return actual == null && expected == null;
    return memoryFields.every(field => actual[field] === expected[field]);
  }

  function staleReview() {
    const error = new Error('这条学习记录已经变动，请重新打开后再修改。');
    error.code = 'STALE_REVIEW';
    return error;
  }

  async function rememberReview(tx, run, entry) {
    if (!run) return;
    const prefs = tx.objectStore('preferences');
    const start = new Date(entry.time).setHours(0, 0, 0, 0);
    const trail = (await resultOf(prefs.get('reviewTrail')) || []).filter(item => item.time >= start);
    trail.push({...entry, run:run === true ? randomId() : run});
    await resultOf(prefs.put(trail, 'reviewTrail'));
    return trail;
  }

  async function forgetReview(tx, matches) {
    const prefs = tx.objectStore('preferences');
    const trail = await resultOf(prefs.get('reviewTrail')) || [];
    const remaining = trail.filter(entry => !matches(entry));
    if (remaining.length !== trail.length) await resultOf(prefs.put(remaining, 'reviewTrail'));
    return remaining;
  }

  // Walk the latest round backwards. Each receipt must still match the card
  // it would undo, including earlier occurrences of the same word in the round.
  function reviewHistory(cards, events, trail = [], now = Date.now()) {
    if (!trail.length || !cards.length) return [];
    const today = new Date(now).setHours(0, 0, 0, 0);
    const byCard = new Map(cards.map(card => [card.id, card]));
    const byEvent = new Map(events.map(event => [event.id, event]));
    const history = [];
    let run;
    for (let i = trail.length - 1; i >= 0; i--) {
      const entry = trail[i], card = byCard.get(entry.cardId);
      if (!card || card.deck !== entry.deck || entry.time < today || entry.time > now) continue;
      if (run && entry.run !== run) break;
      run = entry.run;
      if (!equalSchedule(card.schedule, entry.after)) break;
      if (entry.familiarMark) {
        if (!card.familiar || card.familiarMark !== entry.familiarMark) break;
        history.push({card, familiar:true, revealed:entry.revealed, run});
        byCard.set(card.id, {...card, familiar:false, familiarMark:undefined});
      } else {
        const event = byEvent.get(entry.eventId);
        if (card.familiar || !event || event.first || event.grade !== entry.grade || event.time !== entry.time) break;
        history.push({card, event, grade:event.grade, run});
        byCard.set(card.id, {...card, schedule:event.before});
      }
    }
    return history.reverse();
  }

  function setFamiliar(expected, value, {reviewRun, revealed = false, learning = false} = {}) {
    if (typeof value !== 'boolean') throw new Error('熟词状态无效。');
    let addFirst = [], removeFirst = [];
    return transaction(['cards','preferences'], 'readwrite', async tx => {
      const cards = tx.objectStore('cards');
      const card = await resultOf(cards.get(expected.id));
      if (!card || card.deck !== expected.deck || !equalSchedule(card.schedule, expected.schedule) ||
          !!card.familiar !== !!expected.familiar || card.familiarMark !== expected.familiarMark ||
          !!card.familiar === value) throw staleReview();
      let reviewTrail;
      if (value) {
        card.familiar = true;
        card.familiarMark = randomId();
        if (learning && !card.schedule) {
          card.familiarLearnedAt = Date.now();
          addFirst = [card.familiarLearnedAt];
        }
        reviewTrail = await rememberReview(tx, reviewRun, {cardId:card.id, deck:card.deck, time:Date.now(),
          familiarMark:card.familiarMark, after:card.schedule, revealed});
      } else {
        reviewTrail = await forgetReview(tx, entry => entry.cardId === card.id && !!entry.familiarMark && entry.familiarMark === card.familiarMark);
        if (card.familiarLearnedAt != null) removeFirst = [card.familiarLearnedAt];
        delete card.familiarLearnedAt;
        delete card.familiar;
        delete card.familiarMark;
      }
      await resultOf(cards.put(card));
      return {card:publicCard(card), reviewTrail};
    }, ({card}) => ({from:value ? card.schedule?.due ?? null : undefined,
      to:value ? undefined : card.schedule?.due ?? null, addFirst, removeFirst}));
  }

  // Only pending, unconfirmed Easy scores from the old scheduler qualify.
  // A manual "review now", an overdue card or an actual second rating wins.
  function spreadLegacyFirstChecks(cards, events, settings, now = Date.now()) {
    const plan = WordScheduler.firstCheck;
    const unconfirmed = new Map(events.filter(e => e.first && e.grade === 4 && e.firstCheckDue === undefined).map(e => [e.cardId, e]));
    const pending = cards.filter(c => !c.familiar && c.schedule?.reps === 1 && c.schedule.due > now && unconfirmed.has(c.id))
      .sort((a, b) => a.schedule.lastReview - b.schedule.lastReview || a.id.localeCompare(b.id));
    if (!pending.length) return [];
    const loads = plan.dayLoads(cards.filter(card => !card.familiar)), changes = [];
    for (const card of pending) {
      const event = unconfirmed.get(card.id), original = card.schedule;
      if (event.time !== original.lastReview || Math.abs(original.due - event.time - original.scheduledDays * 86400000) > 2) continue;
      const good = WordScheduler.review(null, 3, event.time, event.retention ?? settings.retention);
      const dates = plan.dates(good, original, now);
      const oldDay = plan.localDay(original.due);
      loads.set(oldDay, loads.get(oldDay) - 1);
      const due = plan.leastBusy(dates, loads), day = plan.localDay(due);
      loads.set(day, (loads.get(day) || 0) + 1);
      if (due === original.due) continue;
      card.schedule = plan.withDue(original, due);
      event.firstCheckDue = due;
      changes.push({card, event});
    }
    return changes;
  }

  async function scheduledRating(cards, previous, event, currentDue) {
    if (previous || event.grade !== 4) {
      delete event.firstCheckDue;
      return WordScheduler.review(previous, event.grade, event.time, event.retention);
    }
    const options = WordScheduler.preview(null, event.time, event.retention), plan = WordScheduler.firstCheck;
    if (event.firstCheckDue === undefined) {
      const dates = plan.dates(options[3], options[4]);
      const counts = new Map();
      const dueIndex = cards.index('due');
      await Promise.all(dates.map(async date => {
        const day = plan.localDay(date);
        const range = IDBKeyRange.bound(day, plan.daysAfter(day, 1), false, true);
        const scheduled = await resultOf(dueIndex.getAll(range));
        const used = scheduled.reduce((total, card) => total + Number(!card.familiar), 0);
        counts.set(day, used - Number(currentDue != null && plan.localDay(currentDue) === day));
      }));
      event.firstCheckDue = plan.leastBusy(dates, counts);
    }
    return plan.withDue(options[4], event.firstCheckDue);
  }

  async function rate(id, grade, previousSchedule, retention = defaults.retention, reviewRun, expectedDeck) {
    if (!validRetention(retention)) throw new Error('目标回忆率应为 75% 至 97%。');
    return transaction(reviewRun ? ['cards', 'events', 'preferences'] : ['cards', 'events'], 'readwrite', async tx => {
      const cards = tx.objectStore('cards');
      const existing = await resultOf(cards.get(id));
      if (!existing) throw new Error('该词条已被删除，请重新开始练习。');
      if (existing.familiar || (expectedDeck !== undefined && existing.deck !== expectedDeck) || !equalSchedule(existing.schedule, previousSchedule)) {
        const issue = new Error('这张词卡已在另一个页面更新，请重新载入练习。');
        issue.code = 'STALE_REVIEW';
        throw issue;
      }
      const event = { id: randomId(), cardId: id, time: Math.max(Date.now(), existing.schedule?.lastReview ?? -Infinity), grade,
        first: existing.schedule == null, before: existing.schedule ?? null, retention };
      const schedule = await scheduledRating(cards, existing.schedule, event);
      const card = publicCard({ ...existing, schedule });
      await Promise.all([
        resultOf(cards.put(storedCard(card))),
        resultOf(tx.objectStore('events').add(event)),
      ]);
      const reviewTrail = !event.first && reviewRun ? await rememberReview(tx, reviewRun, {cardId:id, deck:card.deck,
        time:event.time, eventId:event.id, grade, after:schedule}) : undefined;
      return { card, event, reviewTrail };
    }, ({card, event}) => ({from: previousSchedule?.due ?? null, to: card.schedule.due,
      addFirst: event.first ? [event.time] : []}));
  }

  // Modify one word in one IndexedDB transaction. A past edit replays only
  // the affected suffix. New reviews carry an exact pre-rating snapshot.
  function changeReview(id, expectedSchedule, expectedEvent, action, practiceCard) {
    const regrade = Number.isInteger(action) && action >= 1 && action <= 4;
    if (!regrade && !['undo','reset','due'].includes(action)) throw new Error('无效的学习状态。');
    let change;
    return transaction(['cards','events','preferences'],'readwrite',async tx => {
      const cards=tx.objectStore('cards'), events=tx.objectStore('events');
      const [card,history,settings] = await Promise.all([
        resultOf(cards.get(id)),resultOf(events.index('cardId').getAll(id)),
        resultOf(tx.objectStore('preferences').get('settings')),
      ]);
      if (!card || !equalSchedule(card.schedule,expectedSchedule) ||
          (practiceCard && (card.familiar || card.deck !== practiceCard.deck))) throw staleReview();
      history.sort((a,b)=>a.time-b.time || Number(b.first)-Number(a.first) ||
        (a.before?.reps || 0)-(b.before?.reps || 0) || a.id.localeCompare(b.id));
      const at=history.findIndex(e=>e.id===expectedEvent?.id), selected=history[at];
      if (!selected || selected.grade!==expectedEvent.grade || selected.time!==expectedEvent.time ||
          (practiceCard && at !== history.length - 1)) throw staleReview();
      const retention = settings?.retention ?? defaults.retention;
      change = {from: card.familiar ? undefined : card.schedule?.due ?? null, removeFirst: [], addFirst: []};
      let schedule;
      if (action==='reset') {
        change.removeFirst = history.filter(event => event.first).map(event => event.time);
        await Promise.all(history.map(e=>resultOf(events.delete(e.id))));
        schedule=null;
      } else if (action==='due') {
        schedule={...card.schedule,due:Math.max(Date.now(),card.schedule.lastReview)};
      } else {
        schedule = Object.hasOwn(selected,'before') ? selected.before : history.slice(0,at).reduce((previous,e) => {
          const rated = WordScheduler.review(previous,e.grade,e.time,e.retention ?? retention);
          return e.firstCheckDue === undefined ? rated : WordScheduler.firstCheck.withDue(rated,e.firstCheckDue);
        },null);
        const writes=[];
        for (const event of history.slice(at)) {
          if (event.first) change.removeFirst.push(event.time);
          if (event===selected && action==='undo') {writes.push(resultOf(events.delete(event.id)));continue;}
          const updated={...event,grade:event===selected ? action : event.grade,before:schedule,
            first:schedule==null,retention:event.retention ?? retention};
          if (updated.first) change.addFirst.push(updated.time);
          schedule=await scheduledRating(cards,schedule,updated,card.familiar ? undefined : card.schedule?.due);
          writes.push(resultOf(events.put(updated)));
        }
        await Promise.all(writes);
      }
      const reviewTrail=await forgetReview(tx, entry => action === 'undo' ? entry.eventId === selected.id : entry.cardId === id);
      change.to = card.familiar ? undefined : schedule?.due ?? null;
      card.schedule=schedule;
      await resultOf(cards.put(card));
      return practiceCard ? {card:publicCard(card),reviewTrail} : publicCard(card);
    }, () => change);
  }

  async function saveSettings(input) {
    const settings = validateSettings(input);
    await transaction(['preferences'], 'readwrite', tx => resultOf(tx.objectStore('preferences').put(settings, 'settings')),
      {goal: settings.goal});
    return settings;
  }

  function validateBackup(data) {
    if (!data || !Array.isArray(data.cards) || !Array.isArray(data.events)) throw new Error('备份缺少词条或学习记录。');
    const settings = validateSettings(data.settings);
    const histories = new Map();
    const deckWords = new Set();
    const cards = data.cards.map(input => {
      const fields = wordFields(input, input?.deck);
      const id = requiredText(input.id, '词条编号');
      if (!timestamp(input.created)) throw new Error('有词条的创建时间无效。');
      if (input.schedule === undefined || !WordScheduler.isValidState(input.schedule)) throw new Error('词条的记忆状态无效。');
      const key = JSON.stringify([fields.deck, fields.word.toLowerCase()]);
      if (histories.has(id) || deckWords.has(key)) throw new Error('备份中含有重复的词条或编号。');
      deckWords.add(key);
      histories.set(id, { count: 0, firstCount: 0, firstTime: null, earliest: Infinity, latest: -Infinity });
      const schedule = input.schedule && Object.fromEntries(memoryFields.map(field => [field, input.schedule[field]]));
      if (input.familiar !== undefined && typeof input.familiar !== 'boolean') throw new Error('熟词状态无效。');
      if (input.familiarLearnedAt !== undefined && (!input.familiar || !timestamp(input.familiarLearnedAt) || schedule)) {
        throw new Error('熟词的首次学习时间无效。');
      }
      return { id, ...fields, schedule, created: input.created,
        ...(input.familiarLearnedAt !== undefined ? {familiarLearnedAt:input.familiarLearnedAt} : {}),
        ...(input.familiar ? {familiar:true, familiarMark:typeof input.familiarMark === 'string' && input.familiarMark || randomId()} : {}) };
    });
    const eventIds = new Set();
    const events = data.events.map(input => {
      if (!input || typeof input !== 'object') throw new Error('有学习记录的格式无效。');
      const id = requiredText(input.id, '记录编号');
      const cardId = requiredText(input.cardId, '词条编号');
      const history = histories.get(cardId);
      if (!history || eventIds.has(id)) throw new Error('有学习记录重复或无法匹配到词条。');
      if (!timestamp(input.time) || !Number.isInteger(input.grade) || input.grade < 1 || input.grade > 4 || typeof input.first !== 'boolean') throw new Error('有学习记录的时间或评分无效。');
      eventIds.add(id);
      history.count++;
      history.earliest = Math.min(history.earliest, input.time);
      history.latest = Math.max(history.latest, input.time);
      if (input.first) { history.firstCount++; history.firstTime = input.time; }
      const event={ id, cardId, time:input.time, grade:input.grade, first:input.first };
      if (Object.hasOwn(input,'before')) {
        if (!WordScheduler.isValidState(input.before) || (input.before==null)!==input.first ||
            (input.before && input.before.lastReview>input.time)) throw new Error('评分前的记忆状态无效。');
        event.before=input.before && Object.fromEntries(memoryFields.map(k=>[k,input.before[k]]));
      }
      if (Object.hasOwn(input,'retention')) {
        if (!validRetention(input.retention)) throw new Error('评分记录的目标回忆率无效。');
        event.retention=input.retention;
      }
      if (Object.hasOwn(input,'firstCheckDue')) {
        if (!input.first || input.grade !== 4 || !timestamp(input.firstCheckDue) ||
            input.firstCheckDue < input.time || input.firstCheckDue - input.time > 36500 * 86400000) throw new Error('首次复习日期无效。');
        event.firstCheckDue=input.firstCheckDue;
      }
      return event;
    });
    for (const card of cards) {
      const history = histories.get(card.id);
      if (history.count !== (card.schedule?.reps || 0) ||
          (history.count && (history.firstCount !== 1 || history.firstTime !== history.earliest || history.latest !== card.schedule.lastReview))) {
        throw new Error(`“${card.word}”的学习记录与记忆状态不一致。`);
      }
    }
    return { cards, events, settings };
  }

  async function restore(input) {
    const { cards, events, settings } = validateBackup(input);
    correctReadingGlosses(cards);
    spreadLegacyFirstChecks(cards, events, settings);
    await transaction(['cards', 'events', 'preferences'], 'readwrite', async tx => {
      const cardStore = tx.objectStore('cards');
      const eventStore = tx.objectStore('events');
      const prefs = tx.objectStore('preferences');
      // Keep this installation's one-time pack marker and home selection when a backup replaces the books.
      await Promise.all([resultOf(cardStore.clear()), resultOf(eventStore.clear())]);
      await Promise.all([
        ...cards.map(card => resultOf(cardStore.add(storedCard(card)))),
        ...events.map(event => resultOf(eventStore.add(event))),
        resultOf(prefs.put(settings, 'settings')),
        resultOf(prefs.delete('reviewTrail')),
      ]);
    }, {state: {cards, events, settings}});
  }

  globalThis.Store = Object.freeze({ load, importCards, openChallengePack, saveHomeDeck, updateCard, deleteCard, rate, changeReview, reviewHistory, setFamiliar, saveSettings, validateBackup, restore });
})();
