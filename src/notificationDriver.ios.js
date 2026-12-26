import {requireOptionalNativeModule} from 'expo';
import {category,prefix,testID,reminderDestination} from './reminderPlan';

// A build without the notification module can still open settings and browse
// widgets. Local alerts never ask for a push token or contact a server.
/** @type {typeof import('expo-notifications') | null} */
const N=requireOptionalNativeModule('ExpoNotificationScheduler')?require('expo-notifications'):null;

if(N)N.setNotificationHandler({
  handleNotification:async({request})=>{
    const show=!request.identifier.startsWith(prefix)||request.identifier===testID;
    return {shouldShowBanner:show,shouldShowList:show,shouldPlaySound:show&&request.content.data?.audio!==0,
      shouldSetBadge:false};
  }
});

async function permission(ask=false) {
  let status=await N.getPermissionsAsync();
  if(ask&&!status.granted&&status.canAskAgain){
    status=await N.requestPermissionsAsync({ios:{allowAlert:true,allowSound:true,allowBadge:false}});
  }
  const ios=status.ios?.status;
  if(ios===N.IosAuthorizationStatus.PROVISIONAL)return 'quiet';
  if(status.granted||ios===N.IosAuthorizationStatus.EPHEMERAL)
    return status.ios?.allowsAlert===false?'quiet':'allowed';
  return status.canAskAgain?'unrequested':'denied';
}

let registered=false;
async function register() {
  if(registered)return;
  await N.setNotificationCategoryAsync(category,[
    {identifier:'study',buttonTitle:'继续背词',options:{opensAppToForeground:true}},
    {identifier:'daily',buttonTitle:'今日随手刷',options:{opensAppToForeground:true}},
  ]);
  registered=true;
}

function watch(open){
  let last='';
  function receive(response){
    const link=reminderDestination(response,N.DEFAULT_ACTION_IDENTIFIER);
    if(!link)return;
    const key=response.notification.request.identifier;
    if(key===last)return;
    last=key;
    open(link);
    if(N.getLastNotificationResponse()?.notification.request.identifier===key)
      N.clearLastNotificationResponse();
  }
  const sub=N.addNotificationResponseReceivedListener(receive);
  receive(N.getLastNotificationResponse());
  return ()=>sub.remove();
}

async function dismissIf(obsolete) {
  const visible=await N.getPresentedNotificationsAsync();
  await Promise.all(visible.map(({request})=>
    request.identifier.startsWith(prefix)&&request.identifier!==testID&&obsolete(request.content.data)?
      N.dismissNotificationAsync(request.identifier):null));
}

export const notificationDriver=N?{
  permission,register,watch,dismissIf,
  pending:()=>N.getAllScheduledNotificationsAsync(),
  cancel:id=>N.cancelScheduledNotificationAsync(id),
  schedule:({identifier,content,at})=>N.scheduleNotificationAsync({identifier,content,
    trigger:{type:N.SchedulableTriggerInputTypes.DATE,date:new Date(at)}}),
}:null;
