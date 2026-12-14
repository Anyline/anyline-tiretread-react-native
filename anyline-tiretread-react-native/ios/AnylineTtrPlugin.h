#import <Foundation/Foundation.h>
#import <React/RCTBridgeModule.h>

@interface AnylineTtrPlugin : NSObject

/// Delivers a native event to JS; set by the React Native module.
@property(nonatomic, copy) void (^eventSink)(NSString *name, NSDictionary<NSString *, id> *body);

/// The native event that carries every sidewall scan event.
@property(class, nonatomic, readonly) NSString *sidewallScanEventName;

- (void)isDeviceSupportedWithResolver:(RCTPromiseResolveBlock)resolve
                             rejecter:(RCTPromiseRejectBlock)reject;

- (void)initializeWithOptions:(NSDictionary *)options
                     resolver:(RCTPromiseResolveBlock)resolve
                     rejecter:(RCTPromiseRejectBlock)reject;

- (void)scanWithOptions:(NSDictionary *)options
               resolver:(RCTPromiseResolveBlock)resolve
               rejecter:(RCTPromiseRejectBlock)reject;

- (void)getResultWithOptions:(NSDictionary *)options
                    resolver:(RCTPromiseResolveBlock)resolve
                    rejecter:(RCTPromiseRejectBlock)reject;

- (void)getHeatmapWithOptions:(NSDictionary *)options
                     resolver:(RCTPromiseResolveBlock)resolve
                     rejecter:(RCTPromiseRejectBlock)reject;

- (void)setTestingConfigWithOptions:(NSDictionary *)options
                           resolver:(RCTPromiseResolveBlock)resolve
                           rejecter:(RCTPromiseRejectBlock)reject;

- (void)clearTestingConfigWithResolver:(RCTPromiseResolveBlock)resolve
                               rejecter:(RCTPromiseRejectBlock)reject;

- (void)sendCommentFeedbackWithOptions:(NSDictionary *)options
                              resolver:(RCTPromiseResolveBlock)resolve
                              rejecter:(RCTPromiseRejectBlock)reject;

- (void)sendTreadDepthResultFeedbackWithOptions:(NSDictionary *)options
                                       resolver:(RCTPromiseResolveBlock)resolve
                                       rejecter:(RCTPromiseRejectBlock)reject;

- (void)sendShoulderWearFeedbackWithOptions:(NSDictionary *)options
                                   resolver:(RCTPromiseResolveBlock)resolve
                                   rejecter:(RCTPromiseRejectBlock)reject;

- (void)sendTireIdFeedbackWithOptions:(NSDictionary *)options
                             resolver:(RCTPromiseResolveBlock)resolve
                             rejecter:(RCTPromiseRejectBlock)reject;

- (void)getSdkVersionWithResolver:(RCTPromiseResolveBlock)resolve
                         rejecter:(RCTPromiseRejectBlock)reject;

- (void)getWrapperVersionWithResolver:(RCTPromiseResolveBlock)resolve
                             rejecter:(RCTPromiseRejectBlock)reject;

- (void)tireSidewallScanWithOptions:(NSDictionary *)options
                           resolver:(RCTPromiseResolveBlock)resolve
                           rejecter:(RCTPromiseRejectBlock)reject;

- (void)tireSidewallIsSupportedWithResolver:(RCTPromiseResolveBlock)resolve
                                   rejecter:(RCTPromiseRejectBlock)reject;

- (void)tireSidewallResolvePlayServicesWithResolver:(RCTPromiseResolveBlock)resolve
                                           rejecter:(RCTPromiseRejectBlock)reject;

@end
