package expo.modules.cixu

import android.annotation.SuppressLint
import android.net.Uri
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.InputStream

/**
 * Takes a file out of the package of the app. Expo would lay a second copy of it
 * beside the package first.
 */
class PackModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CixuPack")

    // Says how many bytes it wrote.
    AsyncFunction("extract") Coroutine { name: String, file: Uri ->
      withContext(Dispatchers.IO) {
        open(name).use { source -> File(requireNotNull(file.path)).outputStream().use(source::copyTo) }
      }
    }
  }

  // Metro names the files, so there is no constant for them.
  @SuppressLint("DiscouragedApi")
  private fun open(name: String): InputStream {
    val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
    return context.resources.openRawResource(context.resources.getIdentifier(name, "raw", context.packageName))
  }
}
