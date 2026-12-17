# Hands a sticker picture to Instagram Stories (spec "Integrations pack", Part 1, in project_specs.md).
Pod::Spec.new do |s|
  s.name           = 'StoryShare'
  s.version        = '1.0.0'
  s.summary        = 'Shares a sticker to Instagram Stories'
  s.description    = 'Puts a sticker picture on the clipboard the way Instagram asks and opens the Instagram Stories camera'
  s.author         = 'Balata'
  s.homepage       = 'https://www.balatagolfapp.com'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'UIKit'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
  s.source_files   = "**/*.{h,m,swift}"
end
