import { Ionicons } from '@expo/vector-icons';
import { CameraType, CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as MediaLibrary from 'expo-media-library';

import { FILTERS, FilterId, processPhoto } from './src/photoFilters';

export default function App() {
  const cameraRef = useRef<CameraView>(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [mediaPermission, requestMediaPermission] = MediaLibrary.usePermissions({
    writeOnly: true,
    granularPermissions: ['photo'],
  });
  const [facing, setFacing] = useState<CameraType>('back');
  const [filter, setFilter] = useState<FilterId>('original');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [saved, setSaved] = useState(false);

  const permissionsLoading = !cameraPermission || !mediaPermission;
  const permissionsGranted = cameraPermission?.granted && mediaPermission?.granted;

  const askForPermissions = async () => {
    const camera = await requestCameraPermission();
    if (!camera.granted) return;
    await requestMediaPermission();
  };

  const capturePhoto = async () => {
    if (!cameraRef.current || processing) return;
    try {
      setProcessing(true);
      const result = await cameraRef.current.takePictureAsync({
        quality: 0.92,
        skipProcessing: false,
      });
      const uri = await processPhoto(result.uri, filter);
      setPhotoUri(uri);
      setSaved(false);
    } catch (error) {
      console.error('Photo processing failed:', error);
      Alert.alert('ถ่ายรูปไม่สำเร็จ', 'ลองเปิดแอปใหม่แล้วถ่ายอีกครั้งนะคะ');
    } finally {
      setProcessing(false);
    }
  };

  const savePhoto = async () => {
    if (!photoUri || processing) return;
    try {
      setProcessing(true);
      await MediaLibrary.saveToLibraryAsync(photoUri);
      setSaved(true);
      Alert.alert('บันทึกแล้ว ✨', 'รูปอยู่ในคลังภาพของเครื่องเรียบร้อยค่ะ');
    } catch {
      Alert.alert('บันทึกไม่สำเร็จ', 'โปรดอนุญาตการเข้าถึงรูปภาพแล้วลองใหม่ค่ะ');
    } finally {
      setProcessing(false);
    }
  };

  if (permissionsLoading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator color="#FF6B43" size="large" />
      </View>
    );
  }

  if (!permissionsGranted) {
    return (
      <SafeAreaView style={styles.permissionScreen}>
        <StatusBar style="dark" />
        <View style={styles.permissionArt}>
          <View style={styles.sunDot} />
          <View style={styles.cameraCard}>
            <Ionicons color="#203B61" name="camera" size={76} />
          </View>
          <View style={styles.blueDot} />
        </View>
        <Text style={styles.permissionEyebrow}>PRISM CAMERA</Text>
        <Text style={styles.permissionTitle}>เปิดกล้อง แล้วเก็บสีสันของวันนี้</Text>
        <Text style={styles.permissionBody}>
          แอปต้องใช้กล้องสำหรับถ่ายภาพ และใช้คลังภาพเพื่อบันทึกรูปที่แต่งเสร็จแล้ว
        </Text>
        <Pressable onPress={askForPermissions} style={styles.primaryButton}>
          <Ionicons color="#FFF9F1" name="camera-outline" size={21} />
          <Text style={styles.primaryButtonText}>อนุญาตและเริ่มถ่ายรูป</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (photoUri) {
    const selectedFilter = FILTERS.find((item) => item.id === filter)!;
    return (
      <View style={styles.previewScreen}>
        <StatusBar style="light" />
        <Image source={{ uri: photoUri }} style={styles.previewImage} />
        <View style={styles.previewShade} />
        <SafeAreaView style={styles.previewSafeArea}>
          <View style={styles.previewHeader}>
            <Pressable
              accessibilityLabel="ถ่ายใหม่"
              onPress={() => setPhotoUri(null)}
              style={styles.roundGlassButton}
            >
              <Ionicons color="white" name="close" size={28} />
            </Pressable>
            <View style={styles.filterBadge}>
              <View style={[styles.filterBadgeDot, { backgroundColor: selectedFilter.accent }]} />
              <Text style={styles.filterBadgeText}>{selectedFilter.name}</Text>
            </View>
          </View>

          <View style={styles.previewFooter}>
            <Text style={styles.previewTitle}>ชอบรูปนี้ไหม?</Text>
            <Text style={styles.previewCaption}>
              {saved ? 'เก็บเข้าคลังภาพแล้วค่ะ' : 'บันทึกไว้ หรือกลับไปถ่ายใหม่ได้เลย'}
            </Text>
            <View style={styles.previewActions}>
              <Pressable onPress={() => setPhotoUri(null)} style={styles.secondaryButton}>
                <Ionicons color="#FFF9F1" name="refresh" size={20} />
                <Text style={styles.secondaryButtonText}>ถ่ายใหม่</Text>
              </Pressable>
              <Pressable
                disabled={processing || saved}
                onPress={savePhoto}
                style={[styles.saveButton, saved && styles.saveButtonDone]}
              >
                {processing ? (
                  <ActivityIndicator color="#1B2C47" />
                ) : (
                  <Ionicons
                    color="#1B2C47"
                    name={saved ? 'checkmark-circle' : 'download-outline'}
                    size={21}
                  />
                )}
                <Text style={styles.saveButtonText}>{saved ? 'บันทึกแล้ว' : 'บันทึกรูป'}</Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const selectedFilter = FILTERS.find((item) => item.id === filter)!;
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>PRISM</Text>
          <Text style={styles.subtitle}>keep a little light</Text>
        </View>
        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>READY</Text>
        </View>
      </View>

      <View style={styles.cameraFrame}>
        <CameraView
          facing={facing}
          mirror={facing === 'front'}
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
        />
        <View pointerEvents="none" style={styles.viewfinderShade} />
        <View pointerEvents="none" style={styles.cornerTopLeft} />
        <View pointerEvents="none" style={styles.cornerTopRight} />
        <View pointerEvents="none" style={styles.cornerBottomLeft} />
        <View pointerEvents="none" style={styles.cornerBottomRight} />
        <Pressable
          accessibilityLabel="สลับกล้องหน้าและหลัง"
          onPress={() => setFacing((current) => (current === 'back' ? 'front' : 'back'))}
          style={styles.flipButton}
        >
          <Ionicons color="white" name="camera-reverse-outline" size={23} />
        </Pressable>
        <View style={styles.modePill}>
          <Ionicons color="white" name="sparkles" size={13} />
          <Text style={styles.modePillText}>{selectedFilter.name}</Text>
        </View>
      </View>

      <View style={styles.filterSection}>
        <Text style={styles.sectionLabel}>SELECT A MOOD</Text>
        <View style={styles.filterRow}>
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setFilter(item.id)}
                style={[styles.filterCard, active && styles.filterCardActive]}
              >
                <View style={[styles.filterSwatch, { backgroundColor: item.accent }]}>
                  <Ionicons
                    color={item.id === 'mono' ? '#FFFFFF' : '#203B61'}
                    name={item.icon}
                    size={20}
                  />
                </View>
                <Text style={[styles.filterName, active && styles.filterNameActive]}>
                  {item.name}
                </Text>
                <Text numberOfLines={1} style={styles.filterHint}>{item.hint}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.captureArea}>
        <Text style={styles.captureHint}>แตะเพื่อเก็บช่วงเวลานี้</Text>
        <Pressable
          accessibilityLabel="ถ่ายรูป"
          disabled={processing}
          onPress={capturePhoto}
          style={({ pressed }) => [styles.shutterOuter, pressed && styles.shutterPressed]}
        >
          {processing ? <ActivityIndicator color="#FF6B43" /> : <View style={styles.shutterInner} />}
        </Pressable>
        <View style={styles.counterBubble}>
          <Ionicons color="#203B61" name="image-outline" size={19} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF6E8' },
  loadingScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF6E8' },
  header: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { color: '#203B61', fontSize: 25, lineHeight: 27, fontWeight: '900', letterSpacing: 3 },
  subtitle: { color: '#7990A5', fontSize: 12, marginTop: 2, letterSpacing: 0.7 },
  livePill: { backgroundColor: '#FDE3C7', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 7 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#FF6B43' },
  liveText: { color: '#203B61', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  cameraFrame: { flex: 1, marginHorizontal: 18, borderRadius: 34, overflow: 'hidden', backgroundColor: '#203B61' },
  viewfinderShade: { ...StyleSheet.absoluteFillObject, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', borderRadius: 34 },
  flipButton: { position: 'absolute', right: 16, top: 16, width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(20,30,45,0.38)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
  modePill: { position: 'absolute', left: 16, bottom: 16, flexDirection: 'row', gap: 7, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 18, backgroundColor: 'rgba(20,30,45,0.42)' },
  modePillText: { color: 'white', fontWeight: '700', fontSize: 12 },
  cornerTopLeft: { position: 'absolute', left: 22, top: 22, width: 28, height: 28, borderTopWidth: 2, borderLeftWidth: 2, borderColor: 'rgba(255,255,255,0.78)', borderTopLeftRadius: 8 },
  cornerTopRight: { position: 'absolute', right: 22, top: 78, width: 28, height: 28, borderTopWidth: 2, borderRightWidth: 2, borderColor: 'rgba(255,255,255,0.78)', borderTopRightRadius: 8 },
  cornerBottomLeft: { position: 'absolute', left: 22, bottom: 60, width: 28, height: 28, borderBottomWidth: 2, borderLeftWidth: 2, borderColor: 'rgba(255,255,255,0.78)', borderBottomLeftRadius: 8 },
  cornerBottomRight: { position: 'absolute', right: 22, bottom: 22, width: 28, height: 28, borderBottomWidth: 2, borderRightWidth: 2, borderColor: 'rgba(255,255,255,0.78)', borderBottomRightRadius: 8 },
  filterSection: { paddingTop: 16, paddingHorizontal: 18 },
  sectionLabel: { color: '#8E9EB0', fontWeight: '800', fontSize: 10, letterSpacing: 1.8, marginBottom: 9, marginLeft: 4 },
  filterRow: { flexDirection: 'row', gap: 9 },
  filterCard: { flex: 1, minHeight: 77, borderRadius: 19, backgroundColor: '#FFFDF9', borderWidth: 1.5, borderColor: '#F0E5D6', padding: 9 },
  filterCardActive: { borderColor: '#203B61', backgroundColor: '#F7FBFF', transform: [{ translateY: -2 }] },
  filterSwatch: { width: 31, height: 31, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  filterName: { color: '#53677E', fontWeight: '800', fontSize: 12 },
  filterNameActive: { color: '#203B61' },
  filterHint: { color: '#9AA7B3', fontSize: 9, marginTop: 2 },
  captureArea: { height: 116, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  captureHint: { color: '#8A99A8', width: 84, fontSize: 10, lineHeight: 15 },
  shutterOuter: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: '#FF6B43', backgroundColor: '#FFF6E8', alignItems: 'center', justifyContent: 'center' },
  shutterPressed: { transform: [{ scale: 0.94 }] },
  shutterInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#FF6B43' },
  counterBubble: { width: 45, height: 45, borderRadius: 16, backgroundColor: '#E7F3F5', alignItems: 'center', justifyContent: 'center' },
  permissionScreen: { flex: 1, backgroundColor: '#FFF6E8', alignItems: 'center', paddingHorizontal: 30, justifyContent: 'center' },
  permissionArt: { width: 210, height: 190, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  cameraCard: { width: 150, height: 135, borderRadius: 38, backgroundColor: '#BEE3E6', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-4deg' }] },
  sunDot: { position: 'absolute', width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFB36B', top: 2, right: 5 },
  blueDot: { position: 'absolute', width: 33, height: 33, borderRadius: 17, backgroundColor: '#356A91', bottom: 3, left: 10 },
  permissionEyebrow: { color: '#FF6B43', fontSize: 11, fontWeight: '900', letterSpacing: 2.4, marginBottom: 10 },
  permissionTitle: { color: '#203B61', fontWeight: '900', fontSize: 28, lineHeight: 37, textAlign: 'center' },
  permissionBody: { color: '#74879A', fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: 13, marginBottom: 28 },
  primaryButton: { backgroundColor: '#203B61', borderRadius: 18, height: 56, paddingHorizontal: 24, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  primaryButtonText: { color: '#FFF9F1', fontSize: 15, fontWeight: '800' },
  previewScreen: { flex: 1, backgroundColor: '#111B2A' },
  previewImage: { ...StyleSheet.absoluteFillObject, resizeMode: 'cover' },
  previewShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,17,27,0.14)' },
  previewSafeArea: { flex: 1, justifyContent: 'space-between' },
  previewHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 12 },
  roundGlassButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(17,27,42,0.45)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', alignItems: 'center', justifyContent: 'center' },
  filterBadge: { height: 42, borderRadius: 21, backgroundColor: 'rgba(17,27,42,0.48)', paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' },
  filterBadgeDot: { width: 10, height: 10, borderRadius: 5 },
  filterBadgeText: { color: 'white', fontSize: 12, fontWeight: '800' },
  previewFooter: { margin: 14, borderRadius: 28, padding: 22, backgroundColor: 'rgba(21,34,51,0.84)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  previewTitle: { color: '#FFF9F1', fontSize: 24, fontWeight: '900' },
  previewCaption: { color: '#BCC6CF', fontSize: 12, marginTop: 4, marginBottom: 18 },
  previewActions: { flexDirection: 'row', gap: 10 },
  secondaryButton: { flex: 1, height: 52, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  secondaryButtonText: { color: '#FFF9F1', fontWeight: '800', fontSize: 13 },
  saveButton: { flex: 1.25, height: 52, borderRadius: 17, backgroundColor: '#FFB36B', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  saveButtonDone: { backgroundColor: '#BEE3E6' },
  saveButtonText: { color: '#1B2C47', fontWeight: '900', fontSize: 13 },
});
