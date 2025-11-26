/**
 * VRChat API 配置类型定义
 */

/**
 * VRChat API 配置
 */
export interface VRChatConfig {
  messageOfTheDay: string;
  timeOutWorldId: string;
  hubWorldId: string;
  homeWorldId: string;
  tutorialWorldId: string;
  disableEventStream: boolean;
  disableAvatarGating: boolean;
  disableAvatarCopying: boolean;
  disableCommunityLabs: boolean;
  disableCommunityLabsPromotion: boolean;
  disableHello: boolean;
  disableSteamNetworking: boolean;
  disableOculusSubs: boolean;
  disableUpgradeAccount: boolean;
  disableUdon: boolean;
  plugin: string;
  address: string;
  contactEmail: string;
  supportEmail: string;
  jobsEmail: string;
  copyrightEmail: string;
  moderationEmail: string;
  appName: string;
  serverName: string;
  deploymentGroup: string;
  buildVersionTag: string;
  apiKey: string;
  clientApiKey: string;
  clientBPSCeiling: number;
  clientDisconnectTimeout: number;
  clientReservedPlayerBPS: number;
  clientSentCountAllowance: number;
  analyticsSegmentNewUIPctOfUsers: number;
  analyticsSegmentNewUIResetDate: string;
  uploadAnalysisPercent: number;
  whiteListedAssetUrls: string[];
  clientNetworkingMaxParticipants: number;
  releaseName: string;
  releaseServerVersionStandalone: string;
  downloadLinkWindows: string;
  releaseAppVersionStandalone: string;
  downloadUrls: {
    sdk2: string;
    sdk3: string;
  };
  sdkUnityVersion: string;
  sdkNotAllowedToPublishMessage: string;
  sdkDeveloperFaqUrl: string;
  sdkDiscordUrl: string;
  notAllowedToSelectAvatarInPrivateWorldMessage: string;
  dynamicWorldRows: Array<{
    name: string;
    sortHeading: string;
    sortOwnership: string;
    sortOrder: string;
    platform: string;
    index: number;
    tag?: string;
  }>;
  disableTwoFactorAuth: boolean;
  events: {
    distanceClose: number;
    distanceFactor: number;
    distanceFar: number;
    groupDistance: number;
    maximumBunchSize: number;
    notVisibleFactor: number;
    playerOrderBucketSize: number;
    playerOrderFactor: number;
    slowUpdateFactorThreshold: number;
    viewSegmentLength: number;
  };
  disableFeedbackGating: boolean;
  disableFrontendBuilds: boolean;
  disableRegistration: boolean;
  disableUpload: boolean;
  websocketMaxFriendsRefreshDelay: number;
  websocketQuickReconnectTime: number;
  websocketReconnectMaxDelay: number;
  viveWindowsUrl: string;
  oculusWindowsUrl: string;
  steamWindowsUrl: string;
  constants: {
    GROUPS: {
      MAX_JOINED: number;
      MAX_OWNED: number;
      MAX_JOINED_PLUS: number;
    };
    LANGUAGE: {
      ENABLED_LANGUAGES: string[];
      SPOKEN_LANGUAGE_OPTIONS: string[];
    };
    AVATAR: {
      MAX_BLUEPRINT_ID_LENGTH: number;
      MAX_DESCRIPTION_LENGTH: number;
      MAX_NAME_LENGTH: number;
      THUMBNAIL_RES_MIN: number;
      THUMBNAIL_RES_MAX: number;
      THUMBNAIL_SIZE_LIMIT: number;
    };
  };
}

/**
 * 用户信任等级标签
 */
export enum TrustRankTag {
  VISITOR = 'system_trust_basic',
  NEW_USER = 'system_trust_known',
  USER = 'system_trust_trusted',
  KNOWN_USER = 'system_trust_veteran',
  TRUSTED_USER = 'system_trust_legend',
}

/**
 * 用户信任等级
 */
export enum TrustRank {
  VISITOR = 'Visitor',
  NEW_USER = 'New User',
  USER = 'User',
  KNOWN_USER = 'Known User',
  TRUSTED_USER = 'Trusted User',
  UNKNOWN = 'Unknown',
}
