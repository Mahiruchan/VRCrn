import React, {memo, useEffect, useState} from 'react';

import {
  ActivityIndicator,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import FastImage from 'react-native-fast-image';
import {Text} from 'react-native-paper';

import {useAppTheme} from '@/hooks/useAppTheme';

interface ProfileImageProps {
  size: number;
  imageUrl?: string;
  thumbnailImageUrl?: string;
  userIcon?: string;
  profilePicOverride?: string; // 新增：自定义头像
  style?: StyleProp<ViewStyle>;
  priority?: 'low' | 'normal' | 'high'; // 新增优先级参数
}

/**
 * 通用的头像数据接口（用于提取Props）
 */
export interface ProfileImageData {
  profilePicOverride?: string;
  currentAvatarThumbnailImageUrl?: string;
  thumbnailImageUrl?: string;
  currentAvatarImageUrl?: string;
  imageUrl?: string;
  userIcon?: string;
}

/**
 * 从用户/好友/Feed数据中提取头像Props
 * 统一处理VRChat的多种头像字段命名
 */
export function extractProfileImageProps(data: ProfileImageData): Pick<ProfileImageProps, 'profilePicOverride' | 'thumbnailImageUrl' | 'imageUrl' | 'userIcon'> {
  return {
    profilePicOverride: data.profilePicOverride,
    thumbnailImageUrl:
      data.currentAvatarThumbnailImageUrl || data.thumbnailImageUrl,
    imageUrl: data.currentAvatarImageUrl || data.imageUrl,
    userIcon: data.userIcon,
  };
}

/**
 * 提取旧头像Props（用于显示换装前的头像）
 */
export function extractPreviousProfileImageProps(data: {
  profilePicOverride?: string;
  previousCurrentAvatarThumbnailImageUrl?: string;
  previousCurrentAvatarImageUrl?: string;
  userIcon?: string;
}): Pick<ProfileImageProps, 'profilePicOverride' | 'thumbnailImageUrl' | 'imageUrl' | 'userIcon'> {
  return {
    profilePicOverride: data.profilePicOverride,
    thumbnailImageUrl: data.previousCurrentAvatarThumbnailImageUrl,
    imageUrl: data.previousCurrentAvatarImageUrl,
    userIcon: data.userIcon,
  };
}

function ProfileImageComponent({
  size,
  imageUrl,
  thumbnailImageUrl,
  userIcon,
  profilePicOverride, // 接收profilePicOverride
  style,
  priority = 'normal', // 默认normal
}: ProfileImageProps) {
  const {theme} = useAppTheme();
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(false); // 初始不显示加载，让 FastImage 决定
  const loadingTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = React.useRef(true);
  const currentUrlRef = React.useRef<string>(''); // 跟踪当前URL，避免过时的回调

  // VRChat官方优先级链（参考VRCX）：
  // 1. profilePicOverride (自定义头像，最高优先级)
  // 2. thumbnailImageUrl (头像缩略图)
  // 3. imageUrl (完整头像图)
  // 4. userIcon (VRC+图标，备用)
  const selectedUrl =
    profilePicOverride || thumbnailImageUrl || imageUrl || userIcon || '';

  // 验证URL
  const isValidUrl = (url: string): boolean => {
    if (!url) return false;
    if (!url.startsWith('http://') && !url.startsWith('https://')) return false;
    if (url.includes('placeholder')) return false;
    return true;
  };

  const validUrl = isValidUrl(selectedUrl) ? selectedUrl : '';

  // 转换priority为FastImage的枚举值
  const getPriority = () => {
    switch (priority) {
      case 'high':
        return FastImage.priority.high;
      case 'low':
        return FastImage.priority.low;
      default:
        return FastImage.priority.normal;
    }
  };

  // 清理函数
  const clearLoadingTimeout = () => {
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = null;
    }
  };

  // 安全的状态更新
  const safeSetState = (updater: () => void) => {
    if (isMountedRef.current) {
      updater();
    }
  };

  useEffect(() => {
    isMountedRef.current = true;

    // 当URL变化时，只重置错误状态，不预设加载状态
    // 让 FastImage 的 onLoadStart 来决定是否需要显示加载动画
    if (validUrl !== currentUrlRef.current) {
      currentUrlRef.current = validUrl;
      setImageError(false);
      // 不设置 setIsLoading(true)，避免已缓存图片的闪烁
      clearLoadingTimeout();
    }

    // 清理函数
    return () => {
      isMountedRef.current = false;
      clearLoadingTimeout();
    };
  }, [validUrl]);

  // 显示占位符的条件
  if (!validUrl || imageError) {
    return (
      <View
        style={[
          styles.container,
          styles.placeholder,
          {width: size, height: size, backgroundColor: theme.colors.surfaceVariant},
          style,
        ]}>
        <Text style={[styles.placeholderText, {fontSize: size * 0.5, color: theme.colors.text.tertiary}]}>?</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, {width: size, height: size, backgroundColor: theme.colors.surfaceVariant}, style]}>
      {isLoading && (
        <View style={[styles.loadingOverlay, {width: size, height: size, backgroundColor: theme.colors.surfaceVariant}]}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
        </View>
      )}
      <FastImage
        style={[styles.image, {width: size, height: size}]}
        source={{
          uri: validUrl,
          priority: getPriority(), // 使用动态优先级
          cache: FastImage.cacheControl.immutable, // 使用 immutable 策略：只在URL变化时更新，最佳缓存性能
        }}
        resizeMode={FastImage.resizeMode.cover}
        onLoadStart={() => {
          // 只在真正开始加载时才显示加载动画和启动超时
          // 如果图片已缓存，这个回调会立即跟随 onLoad，不会有明显的加载闪烁
          safeSetState(() => {
            setIsLoading(true);
          });

          // 启动10秒超时保护
          clearLoadingTimeout();
          loadingTimeoutRef.current = setTimeout(() => {
            safeSetState(() => {
              setIsLoading(false);
              setImageError(true);
            });
          }, 10000);
        }}
        onLoad={() => {
          clearLoadingTimeout(); // 清除超时定时器
          safeSetState(() => {
            setIsLoading(false);
            setImageError(false);
          });
        }}
        onError={() => {
          clearLoadingTimeout(); // 清除超时定时器
          safeSetState(() => {
            setIsLoading(false);
            setImageError(true);
          });
        }}
      />
    </View>
  );
}

// 组件重渲染控制：通过 React.memo 比较关键 props（尺寸、头像 URL、缩略图、用户图标、自定义头像、优先级），减少不必要的重渲染
export default memo(ProfileImageComponent, (prevProps, nextProps) => {
  return (
    prevProps.size === nextProps.size &&
    prevProps.imageUrl === nextProps.imageUrl &&
    prevProps.thumbnailImageUrl === nextProps.thumbnailImageUrl &&
    prevProps.userIcon === nextProps.userIcon &&
    prevProps.profilePicOverride === nextProps.profilePicOverride && // 添加比较
    prevProps.priority === nextProps.priority
  );
});

const styles = StyleSheet.create({
  container: {
    borderRadius: 1000,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    borderRadius: 1000,
  },
  placeholder: {
  },
  placeholderText: {
  },
  loadingOverlay: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
    borderRadius: 1000,
  },
});
