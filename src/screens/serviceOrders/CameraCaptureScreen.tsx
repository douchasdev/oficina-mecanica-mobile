import React, { useRef, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import * as serviceOrderRepository from '../../database/repositories/serviceOrderRepository';
import { persistPhoto } from '../../utils/photos';
import { colors, spacing, typography } from '../../theme';
import type { ServiceOrdersStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<ServiceOrdersStackParamList, 'CameraCapture'>;

/** RT8 — captura de imagem com a câmera do dispositivo. */
export function CameraCaptureScreen({ route, navigation }: Props) {
  const { serviceOrderId } = route.params;
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [saving, setSaving] = useState(false);

  if (!permission) {
    return <Screen><Text style={styles.msg}>Carregando câmera...</Text></Screen>;
  }

  if (!permission.granted) {
    return (
      <Screen>
        <View style={styles.center}>
          <Icon name="camera-outline" size={48} color={colors.primary} />
          <Text style={styles.msg}>Precisamos de acesso à câmera para fotografar o veículo.</Text>
          <Button title="Permitir câmera" onPress={requestPermission} />
        </View>
      </Screen>
    );
  }

  async function takePicture() {
    if (!cameraRef.current) return;
    setSaving(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.6 });
      if (photo?.uri) {
        // Copia do cache para armazenamento estável antes de salvar a URI.
        const storedUri = await persistPhoto(photo.uri);
        await serviceOrderRepository.addPhoto(serviceOrderId, storedUri);
        navigation.goBack();
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível capturar a foto.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.fill}>
      <CameraView ref={cameraRef} style={styles.fill} facing="back" />
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.shutter, saving && styles.shutterDisabled]}
          onPress={takePicture}
          disabled={saving}
        />
        <Text style={styles.hint}>Toque para capturar</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg },
  msg: { ...typography.body, color: colors.text, textAlign: 'center' },
  controls: { position: 'absolute', bottom: 40, left: 0, right: 0, alignItems: 'center' },
  shutter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#fff',
    borderWidth: 4,
    borderColor: colors.primary,
  },
  shutterDisabled: { opacity: 0.5 },
  hint: { color: '#fff', marginTop: spacing.sm, ...typography.caption },
});
