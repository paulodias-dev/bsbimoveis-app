import { useRef, useState } from 'react';
import { Text } from '@/components/ui/Kit';
import { FlatList, Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { PropertyPhoto } from '@/types/api';
import { colors } from '@/theme/tokens';

function Frame({ uri, index, full }: { uri: string; index: number; full: boolean }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <View style={styles.fallback}>
      <Text>Foto indisponível</Text>
    </View>
  ) : (
    <Image
      accessibilityLabel={'Foto ' + (index + 1)}
      onError={() => setFailed(true)}
      source={{ uri }}
      resizeMode={full ? 'contain' : 'cover'}
      style={styles.image}
    />
  );
}
export function Gallery({ photos }: { photos: PropertyPhoto[] }) {
  const [width, setWidth] = useState(0),
    [index, setIndex] = useState(0),
    [full, setFull] = useState(false);
  const list = useRef<FlatList<PropertyPhoto>>(null);
  const active = Math.min(index, photos.length - 1);
  function change(next: number) {
    setIndex(next);
    list.current?.scrollToIndex({ index: next, animated: false });
  }
  if (!photos.length)
    return (
      <View style={[styles.fallback, { height: 200, flex: 0, minHeight: 200 }]}>
        <Text>Sem fotos disponíveis</Text>
      </View>
    );
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        borderRadius: 0,
        overflow: 'hidden',
        height: Math.min(420, Math.max(210, width * 0.87)),
        backgroundColor: colors.surfaceAlt,
      }}
    >
      {width > 0 && (
        <FlatList
          key={width}
          ref={list}
          data={photos}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={active}
          initialNumToRender={2}
          windowSize={3}
          maxToRenderPerBatch={2}
          getItemLayout={(_, i) => ({ length: width, offset: i * width, index: i })}
          keyExtractor={(photo) => photo.url}
          onMomentumScrollEnd={(e) =>
            setIndex(
              Math.max(
                0,
                Math.min(photos.length - 1, Math.round(e.nativeEvent.contentOffset.x / width)),
              ),
            )
          }
          renderItem={({ item, index: i }) => (
            <Pressable
              style={{ width }}
              accessibilityRole="button"
              accessibilityLabel={'Ampliar foto ' + (i + 1) + ' de ' + photos.length}
              onPress={() => {
                setIndex(i);
                setFull(true);
              }}
            >
              <Frame uri={item.url} index={i} full={false} />
            </Pressable>
          )}
        />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ampliar galeria"
        onPress={() => setFull(true)}
        style={styles.counter}
      >
        <Ionicons name="expand" color="white" size={17} />
        <Text style={styles.caption}>
          {active + 1} / {photos.length}
        </Text>
      </Pressable>
      <Modal visible={full} animationType="fade" onRequestClose={() => setFull(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#182741' }}>
          <Pressable
            style={styles.control}
            accessibilityRole="button"
            onPress={() => setFull(false)}
          >
            <Text style={styles.caption}>Fechar galeria</Text>
          </Pressable>
          {full && (
            <Frame key={photos[active]!.url} uri={photos[active]!.url} index={active} full />
          )}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-evenly',
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Foto anterior"
              disabled={active === 0}
              style={styles.control}
              onPress={() => change(active - 1)}
            >
              <Ionicons
                name="chevron-back"
                color={active === 0 ? '#667085' : 'white'}
                size={26}
              />
            </Pressable>
            <Text accessibilityLiveRegion="polite" style={styles.caption}>
              {active + 1} / {photos.length}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Próxima foto"
              disabled={active === photos.length - 1}
              style={styles.control}
              onPress={() => change(active + 1)}
            >
              <Ionicons
                name="chevron-forward"
                color={active === photos.length - 1 ? '#667085' : 'white'}
                size={26}
              />
            </Pressable>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
  },
  image: { width: '100%', flex: 1 },
  caption: { color: 'white', fontWeight: '700' },
  control: { padding: 16, alignSelf: 'center' },
  counter: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: 'rgba(16,24,40,0.82)',
  },
});
