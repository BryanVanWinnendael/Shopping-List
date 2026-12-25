Pod::Spec.new do |s|
  s.name           = 'KitchenTimer'
  s.version        = '1.0.0'
  s.summary        = 'Cooking timers that ring like the ones of the Clock app'
  s.license        = '0BSD'
  s.author         = 'Shopping List'
  s.homepage       = 'https://developer.apple.com/documentation/alarmkit'
  s.platforms      = {
    :ios => '16.4'
  }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  # Older iPhones don't have it.
  s.weak_frameworks = 'AlarmKit'

  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES'
  }
end
