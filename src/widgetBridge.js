// Web builds have no WidgetKit host.
export function useHomeWidgets(_props) {
  return {status:'web',showWords:false,refresh:null,toggle:null};
}
