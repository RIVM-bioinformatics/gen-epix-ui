import type { CommonDbFeatureFlagsResponseBody } from '@gen-epix/api-commondb';
import { singleton } from 'tsyringe';

@singleton()
export class FeatureFlagsService {
  public get featureFlags(): CommonDbFeatureFlagsResponseBody['feature_flags'] {
    const featureFlags = this.__featureFlags;
    if (featureFlags === null) {
      throw new Error('Feature flags have not been loaded yet');
    }
    return featureFlags;
  }


  public set featureFlags(featureFlags: CommonDbFeatureFlagsResponseBody['feature_flags']) {
    this.__featureFlags = featureFlags;
  }


  private __featureFlags: CommonDbFeatureFlagsResponseBody['feature_flags'] | null = null;

}
