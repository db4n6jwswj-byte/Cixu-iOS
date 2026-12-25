import React from 'react';

// App owns the foreground and overlay state. Descendants do not start a
// second AppState listener per button or perform frame-by-frame React updates.
export const MotionVisibilityContext=React.createContext(true);
