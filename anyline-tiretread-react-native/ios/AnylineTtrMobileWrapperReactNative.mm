#import "AnylineTtrMobileWrapperReactNative.h"
#import "AnylineTtrPlugin.h"

@interface AnylineTtrMobileWrapperReactNative ()

@property(nonatomic, strong) AnylineTtrPlugin *plugin;

@end

@implementation AnylineTtrMobileWrapperReactNative

RCT_EXPORT_MODULE()

- (instancetype)init
{
  self = [super init];
  if (self) {
    _plugin = [AnylineTtrPlugin new];
    __weak AnylineTtrMobileWrapperReactNative *weakSelf = self;
    _plugin.eventSink = ^(NSString *name, NSDictionary<NSString *, id> *body) {
      [weakSelf sendEventWithName:name body:body];
    };
  }
  return self;
}

- (NSArray<NSString *> *)supportedEvents
{
  return @[ AnylineTtrPlugin.sidewallScanEventName ];
}

- (dispatch_queue_t)methodQueue
{
  return dispatch_get_main_queue();
}

RCT_EXPORT_METHOD(isDeviceSupported:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin isDeviceSupportedWithResolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(initialize:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin initializeWithOptions:options resolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(scan:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin scanWithOptions:options resolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(getResult:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin getResultWithOptions:options resolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(getHeatmap:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin getHeatmapWithOptions:options resolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(setTestingConfig:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin setTestingConfigWithOptions:options resolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(clearTestingConfig:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin clearTestingConfigWithResolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(sendCommentFeedback:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin sendCommentFeedbackWithOptions:options resolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(sendTreadDepthResultFeedback:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin sendTreadDepthResultFeedbackWithOptions:options resolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(sendShoulderWearFeedback:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin sendShoulderWearFeedbackWithOptions:options resolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(sendTireIdFeedback:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin sendTireIdFeedbackWithOptions:options resolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(getSdkVersion:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin getSdkVersionWithResolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(getWrapperVersion:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin getWrapperVersionWithResolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(tireSidewallScan:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin tireSidewallScanWithOptions:options resolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(tireSidewallIsSupported:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin tireSidewallIsSupportedWithResolver:resolve rejecter:reject];
}

RCT_EXPORT_METHOD(tireSidewallResolvePlayServices:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self.plugin tireSidewallResolvePlayServicesWithResolver:resolve rejecter:reject];
}

@end
