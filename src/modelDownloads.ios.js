import {requireOptionalNativeModule} from 'expo';
import * as FS from 'expo-file-system/legacy';
import {createModelDownloadService} from './modelDownloadService';
import {withModelTransition} from './modelCapabilities';
const coordinator=createModelDownloadService({
  manager:requireOptionalNativeModule('CixuModelManager'),fs:FS,transition:withModelTransition,
});
export function createModelDownloads(){return coordinator;}
