import React from 'react';
import {useTranslation} from 'react-i18next';

import {StyleSheet, View} from 'react-native';
import {Button, Dialog, Portal, Text, TextInput} from 'react-native-paper';

interface Props {
  visible: boolean;
  onDismiss: () => void;
  onVerify: (method: 'otp' | 'totp' | 'emailotp', code: string) => void;
  availableMethods?: string[];
}

export default function TwoFactorDialog({
  visible,
  onDismiss,
  onVerify,
  availableMethods = [],
}: Props) {
  const {t} = useTranslation();
  const [code, setCode] = React.useState('');
  const [method, setMethod] = React.useState<'otp' | 'totp' | 'emailotp'>(
    'totp',
  );

  // Auto-select the first available method
  React.useEffect(() => {
    if (availableMethods.length > 0) {
      if (availableMethods.includes('totp')) {
        setMethod('totp');
      } else if (availableMethods.includes('otp')) {
        setMethod('otp');
      } else if (availableMethods.includes('emailotp')) {
        setMethod('emailotp');
      }
    }
  }, [availableMethods]);

  const getMethodDisplayName = (methodName: string) => {
    switch (methodName) {
      case 'totp':
        return t('login.two_factor.authenticator_app');
      case 'otp':
        return t('login.two_factor.sms_phone');
      case 'emailotp':
        return t('login.two_factor.email');
      default:
        return methodName.toUpperCase();
    }
  };

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.Title>{t('login.two_factor.title')}</Dialog.Title>
        <Dialog.Content>
          <Text>{t('login.two_factor.select_method')}</Text>
          {/* spacer */}
          <View style={styles.spacerSmall} />
          <View style={styles.methodRow}>
            {availableMethods.map(availableMethod => (
              <Button
                key={availableMethod}
                mode={method === availableMethod ? 'contained' : 'outlined'}
                onPress={() =>
                  setMethod(availableMethod as 'otp' | 'totp' | 'emailotp')
                }
                compact>
                {getMethodDisplayName(availableMethod)}
              </Button>
            ))}
          </View>
          {/* spacer */}
          <View style={styles.spacerMedium} />
          <TextInput
            label={t('login.two_factor.verification_code')}
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            autoFocus
          />
          {/* spacer */}
          <View style={styles.spacerSmall} />
          <Text variant="bodySmall" style={styles.hintText}>
            {method === 'totp' && (
              <Text>{t('login.two_factor.hint_totp')}</Text>
            )}
            {method === 'otp' && (
              <Text>{t('login.two_factor.hint_otp')}</Text>
            )}
            {method === 'emailotp' && (
              <Text>{t('login.two_factor.hint_emailotp')}</Text>
            )}
          </Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>{t('common.cancel')}</Button>
          <Button onPress={() => onVerify(method, code)} disabled={!code}>
            {t('login.two_factor.verify')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  spacerSmall: {height: 8},
  spacerMedium: {height: 12},
  methodRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  hintText: {color: '#666'},
});
