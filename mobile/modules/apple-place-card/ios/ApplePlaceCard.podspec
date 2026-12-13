# Opens Apple's own Maps place card inside the app (spec "Golf Trip Home, Apple look", Phase 4 in project_specs.md).
Pod::Spec.new do |s|
  s.name           = 'ApplePlaceCard'
  s.version        = '1.0.0'
  s.summary        = 'Shows the Apple Maps place card for a place'
  s.description    = 'Finds a place with Apple Maps search and shows Apple place card (iOS 18+) as a slide-up'
  s.author         = 'Balata'
  s.homepage       = 'https://themaroon.site'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'MapKit'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
  s.source_files   = "**/*.{h,m,swift}"
end
