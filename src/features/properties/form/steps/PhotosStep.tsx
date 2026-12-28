import { useState } from 'react';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Text } from '@/components/ui/Kit';
import { Alert, Image, Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { Property } from '@/types/api';
import { colors, radius, spacing } from '@/theme/tokens';
import { imageAssetName, type PreparedPropertyImage } from '../../propertyService';

interface PhotosStepProps {
  property: Property;
  isUploading: boolean;
  busyPhotoId: number | null;
  onPreparing: (active: boolean) => void;
  onUpload: (images: PreparedPropertyImage[]) => Promise<void>;
  onRemove: (photoId: number) => Promise<void>;
  onMove: (photoId: number, direction: -1 | 1 | 'cover') => Promise<void>;
  onFeedback: (message: string | null, tone?: 'success' | 'error') => void;
}

async function prepareAsset(
  asset: ImagePicker.ImagePickerAsset,
  index: number,
): Promise<PreparedPropertyImage> {
  const context = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > 1920)
    context.resize(asset.width >= asset.height ? { width: 1920 } : { height: 1920 });
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ compress: 0.86, format: SaveFormat.JPEG });

  return {
    uri: saved.uri,
    name: imageAssetName({ ...asset, mimeType: 'image/jpeg' }, index).replace(
      /\.[^.]+$/,
      '.jpg',
    ),
    type: 'image/jpeg',
  };
}

export function PhotosStep({
  property,
  isUploading,
  busyPhotoId,
  onPreparing,
  onUpload,
  onRemove,
  onMove,
  onFeedback,
}: PhotosStepProps) {
  const photos = [...(property.photos ?? [])].sort(
    (left, right) => left.sort_order - right.sort_order,
  );
  const photoLimit = property.photo_limit;
  const remaining = photoLimit == null ? null : Math.max(photoLimit - photos.length, 0);

  const [preparing, setPreparing] = useState(false);
  const locked = preparing || isUploading || busyPhotoId !== null;
  async function pickPhotos(mode: 'batch' | 'crop' | 'camera') {
    if (locked) return;
    setPreparing(true);
    onPreparing(true);
    try {
      if (remaining === 0) {
        onFeedback('O limite de fotos do plano foi atingido.', 'error');
        return;
      }

      const permission =
        mode === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        onFeedback('Autorize o acesso à câmera ou à galeria nas configurações.', 'error');
        return;
      }

      const result =
        mode === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              quality: 1,
            })
          : await ImagePicker.launchImageLibraryAsync(
              mode === 'batch'
                ? {
                    mediaTypes: ['images'],
                    allowsMultipleSelection: true,
                    selectionLimit: Math.min(remaining ?? 10, 10),
                    quality: 1,
                  }
                : { mediaTypes: ['images'], allowsEditing: true, quality: 1 },
            );
      if (result.canceled || !result.assets.length) return;
      if (result.assets.length > Math.min(remaining ?? 10, 10))
        throw new Error('Selecione menos fotos por envio.');
      const prepared: PreparedPropertyImage[] = [];
      for (const [index, asset] of result.assets.entries()) {
        onFeedback('Preparando foto ' + (index + 1) + ' de ' + result.assets.length);
        prepared.push(await prepareAsset(asset, index));
      }
      await onUpload(prepared);
    } catch (error) {
      onFeedback(
        error instanceof Error ? error.message : 'Não foi possível preparar as imagens.',
        'error',
      );
    } finally {
      setPreparing(false);
      onPreparing(false);
    }
  }

  return (
    <View style={styles.container}>
      <Card style={styles.headerCard}>
        <Text style={styles.title}>Fotos do anúncio</Text>
        <Text style={styles.description}>
          A primeira foto é a capa. As imagens são redimensionadas e comprimidas antes do envio.
        </Text>
        <View style={styles.metrics}>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{photos.length}</Text>
            <Text style={styles.metricLabel}>enviadas</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{photoLimit ?? '∞'}</Text>
            <Text style={styles.metricLabel}>limite</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{remaining ?? '∞'}</Text>
            <Text style={styles.metricLabel}>disponíveis</Text>
          </View>
        </View>
        <Button
          label={isUploading ? 'Enviando fotos...' : 'Selecionar fotos'}
          loading={isUploading || preparing}
          disabled={locked || remaining === 0}
          onPress={() => void pickPhotos('batch')}
        />
        <Button
          label="Recortar e enviar uma foto"
          variant="secondary"
          disabled={locked || remaining === 0}
          onPress={() => void pickPhotos('crop')}
        />
        <Button
          label="Usar câmera"
          variant="secondary"
          disabled={locked || remaining === 0}
          onPress={() => void pickPhotos('camera')}
        />
      </Card>

      {photos.length === 0 ? (
        <Card>
          <Text style={styles.emptyTitle}>Nenhuma foto enviada</Text>
          <Text style={styles.emptyText}>
            Adicione imagens claras dos ambientes. O anúncio pode ser salvo como rascunho antes
            da publicação.
          </Text>
        </Card>
      ) : (
        <View style={styles.list}>
          {photos.map((photo, index) => {
            const busy = locked;
            return (
              <Card key={photo.id} style={styles.photoCard}>
                <View style={styles.imageShell}>
                  <Image source={{ uri: photo.url }} style={styles.image} />
                  {index === 0 ? (
                    <View style={styles.coverBadge}>
                      <Text style={styles.coverText}>CAPA</Text>
                    </View>
                  ) : null}
                </View>
                <View style={styles.photoInfo}>
                  <Text style={styles.photoTitle} numberOfLines={1}>
                    {photo.original_name || `Foto ${index + 1}`}
                  </Text>
                  <Text style={styles.photoHint}>Posição {index + 1}</Text>
                  {index > 0 && (
                    <Button
                      label="Definir como capa"
                      variant="secondary"
                      disabled={busy}
                      onPress={() => void onMove(photo.id, 'cover')}
                    />
                  )}
                  <View style={styles.actions}>
                    <Pressable
                      disabled={busy || index === 0}
                      onPress={() => void onMove(photo.id, -1)}
                      style={[styles.smallButton, (busy || index === 0) && styles.disabled]}
                    >
                      <Text style={styles.smallButtonText}>Anterior</Text>
                    </Pressable>
                    <Pressable
                      disabled={busy || index === photos.length - 1}
                      onPress={() => void onMove(photo.id, 1)}
                      style={[
                        styles.smallButton,
                        (busy || index === photos.length - 1) && styles.disabled,
                      ]}
                    >
                      <Text style={styles.smallButtonText}>Próxima</Text>
                    </Pressable>
                    <Pressable
                      disabled={busy}
                      onPress={() =>
                        Alert.alert('Excluir foto?', 'A imagem será removida do anúncio.', [
                          { text: 'Cancelar', style: 'cancel' },
                          {
                            text: 'Excluir',
                            style: 'destructive',
                            onPress: () => void onRemove(photo.id),
                          },
                        ])
                      }
                      style={[styles.removeButton, busy && styles.disabled]}
                    >
                      <Text style={styles.removeButtonText}>
                        {busy ? 'Aguarde' : 'Excluir'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  headerCard: { gap: spacing.md },
  title: { color: colors.text, fontSize: 18, fontWeight: '900' },
  description: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  metrics: { flexDirection: 'row', gap: spacing.sm },
  metric: {
    flex: 1,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    padding: spacing.sm,
    alignItems: 'center',
  },
  metricValue: { color: colors.text, fontSize: 18, fontWeight: '900' },
  metricLabel: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  emptyText: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: spacing.xs },
  list: { gap: spacing.md },
  photoCard: { padding: spacing.sm, flexDirection: 'row', gap: spacing.md },
  imageShell: {
    width: 112,
    height: 104,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surfaceAlt,
  },
  image: { width: '100%', height: '100%' },
  coverBadge: {
    position: 'absolute',
    left: spacing.xs,
    top: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  coverText: { color: colors.white, fontSize: 9, fontWeight: '900' },
  photoInfo: { flex: 1, justifyContent: 'center', gap: spacing.xs },
  photoTitle: { color: colors.text, fontSize: 13, fontWeight: '800' },
  photoHint: { color: colors.textMuted, fontSize: 11 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  smallButton: {
    borderRadius: radius.sm,
    backgroundColor: colors.brandSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
  },
  smallButtonText: { color: colors.brandDark, fontSize: 11, fontWeight: '800' },
  removeButton: {
    borderRadius: radius.sm,
    backgroundColor: '#FEE4E2',
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
  },
  removeButtonText: { color: colors.danger, fontSize: 11, fontWeight: '800' },
  disabled: { opacity: 0.4 },
});
