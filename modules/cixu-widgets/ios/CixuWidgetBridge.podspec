Pod::Spec.new do |s|
  s.name = 'CixuWidgetBridge'
  s.version = '1.0.0'
  s.summary = 'Private on-device widget timeline bridge for Cixu'
  s.homepage = 'https://github.com/'
  s.author = 'Cixu'
  s.license = { :type => 'MITNC-1.0', :file => 'LICENSE' }
  s.source = { :path => '.' }
  s.platform = :ios, '16.4'
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'WidgetKit', 'CoreML'
  # Bundle optional resources without attempting to compile existing .mlmodelc files.
  bundles = {}
  voice_root = File.join(__dir__, 'Voice')
  if File.file?(File.join(voice_root, 'integrity.json')) && File.directory?(File.join(voice_root, 'Text.mlmodelc')) && File.directory?(File.join(voice_root, 'Sound.mlmodelc'))
    bundles['CixuVoice'] = 'Voice/*'
  end
  bundles['CixuMeaning'] = 'Meaning/*' if Dir.exist?(File.join(__dir__, 'Meaning'))
  s.resource_bundles = bundles unless bundles.empty?
  s.source_files = '*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
