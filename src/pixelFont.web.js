import {useFonts} from 'expo-font';
import {pixelName} from './typography';

const files={[pixelName]:require('../assets/fonts/CixuPixel12-Quill.ttf')};
export const usePixelFont=()=>useFonts(files)[0];
