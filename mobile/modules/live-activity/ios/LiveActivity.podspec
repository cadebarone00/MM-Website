# The app's bridge to Apple's Live Activities (spec "Live Activity in Swift" in project_specs.md).
Pod::Spec.new do |s|
  s.name           = 'LiveActivity'
  s.version        = '1.0.0'
  s.summary        = 'Starts, updates and ends the round Live Activity'
  s.description    = 'Starts, updates and ends the round Live Activity drawn by the BalataWidgets extension'
  s.author         = 'Balata'
  s.homepage       = 'https://themaroon.site'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'ActivityKit'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
  s.source_files   = "**/*.{h,m,swift}"
end
