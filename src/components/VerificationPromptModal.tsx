import React, { useState } from 'react';
import { Modal, Platform, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BlurView } from '@react-native-community/blur';
import { BadgeCheck, Camera, Fingerprint, Share2 } from 'lucide-react-native';
import type { VerificationPromptStatus } from '../utils/verificationPrompt';
import { createVerificationShareLink } from '../api/profile';

type Props = {
  visible: boolean;
  status: VerificationPromptStatus | null;
  onVerifyPhoto: () => void;
  onVerifyAadhaar: () => void;
};

const StatusPill = ({ verified }: { verified: boolean }) => (
  <View style={[styles.statusPill, verified ? styles.statusVerified : styles.statusPending]}>
    <Text style={[styles.statusText, verified ? styles.statusVerifiedText : styles.statusPendingText]}>
      {verified ? 'Verified' : 'Pending'}
    </Text>
  </View>
);

const blurProps =
  Platform.OS === 'android'
    ? {
        blurType: 'dark' as const,
        blurAmount: 12,
        blurRadius: 12,
        downsampleFactor: 8,
        overlayColor: 'rgba(0,0,0,0.24)',
        autoUpdate: true,
      }
    : {
        blurType: 'dark' as const,
        blurAmount: 12,
        reducedTransparencyFallbackColor: 'rgba(0,0,0,0.45)',
      };

export default function VerificationPromptModal({
  visible,
  status,
  onVerifyPhoto,
  onVerifyAadhaar,
}: Props) {
  const [sharing, setSharing] = useState(false);

  if (!status?.shouldShow) return null;

  const photoVerified = status.profilePhotoVerified;
  const aadhaarVerified = status.aadhaarNumberVerified;

  const handleShare = async () => {
    try {
      setSharing(true);
      const result = await createVerificationShareLink();
      const shareUrl = `https://matrimony-user.onrender.com/verify-relative/${result?.token}`;
      await Share.share({
        message: `Please complete verification for this ShubhaKalyana profile: ${shareUrl}`,
      });
    } catch {
      // Sharing failure is non-critical; user can retry.
    } finally {
      setSharing(false);
    }
  };

  // No way to dismiss it: the phone back button does nothing here, and it
  // only goes away once the photo and Aadhaar are both verified.
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={styles.overlay}>
        <BlurView pointerEvents="none" style={styles.blurLayer} {...blurProps} />
        <View pointerEvents="none" style={styles.dimLayer} />
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <Text style={styles.eyebrow}>Account Verification</Text>
              <Text style={styles.title}>Complete your verification</Text>
            </View>
          </View>

          <View style={styles.body}>
            <View style={styles.statusRow}>
              <View style={styles.statusLeft}>
                <View style={[styles.iconBox, styles.photoIconBox]}>
                  {photoVerified ? (
                    <BadgeCheck color="#D20236" size={20} />
                  ) : (
                    <Camera color="#D20236" size={20} />
                  )}
                </View>
                <View>
                  <Text style={styles.itemTitle}>Profile photo</Text>
                  <Text style={styles.itemSub}>Live selfie match</Text>
                </View>
              </View>
              <StatusPill verified={photoVerified} />
            </View>

            <View style={styles.statusRow}>
              <View style={styles.statusLeft}>
                <View style={[styles.iconBox, styles.aadhaarIconBox]}>
                  {aadhaarVerified ? (
                    <BadgeCheck color="#2563eb" size={20} />
                  ) : (
                    <Fingerprint color="#2563eb" size={20} />
                  )}
                </View>
                <View>
                  <Text style={styles.itemTitle}>Aadhaar number</Text>
                  <Text style={styles.itemSub}>Identity check</Text>
                </View>
              </View>
              <StatusPill verified={aadhaarVerified} />
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.primaryBtn, photoVerified && styles.disabledBtn]}
              onPress={onVerifyPhoto}
              disabled={photoVerified}
            >
              <Camera color="#fff" size={17} />
              <Text style={styles.primaryText}>{photoVerified ? 'Photo Verified' : 'Verify Photo'}</Text>
            </TouchableOpacity>

            {photoVerified && !aadhaarVerified ? (
              // Photo done -> Aadhaar is the next step, so it becomes the highlighted main button.
              <TouchableOpacity
                style={[styles.primaryBtn, styles.nextStepBtn]}
                onPress={onVerifyAadhaar}
              >
                <Fingerprint color="#fff" size={17} />
                <Text style={styles.primaryText}>Verify Aadhaar</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.secondaryBtn, aadhaarVerified && styles.secondaryDisabledBtn]}
                onPress={onVerifyAadhaar}
                disabled={aadhaarVerified}
              >
                <Fingerprint color={aadhaarVerified ? '#aaa' : '#333'} size={17} />
                <Text style={[styles.secondaryText, aadhaarVerified && styles.secondaryDisabledText]}>
                  {aadhaarVerified ? 'Aadhaar Verified' : 'Verify Aadhaar'}
                </Text>
              </TouchableOpacity>
            )}

            {!(photoVerified && aadhaarVerified) ? (
              <TouchableOpacity
                style={styles.shareBtn}
                onPress={handleShare}
                disabled={sharing}
              >
                <Share2 color="#333" size={16} />
                <Text style={styles.shareText}>
                  {sharing ? 'Preparing link...' : 'Share verification link'}
                </Text>
              </TouchableOpacity>
            ) : null}

          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  blurLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  dimLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 12,
    backgroundColor: '#fff',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
  },
  headerTextWrap: { flex: 1 },
  eyebrow: {
    color: '#D20236',
    fontSize: 11,
    fontFamily: 'Outfit-ExtraBold',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  title: {
    marginTop: 7,
    color: '#111',
    fontSize: 22,
    fontFamily: 'Outfit-Black',
  },
  body: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 10,
  },
  statusRow: {
    minHeight: 76,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  statusLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoIconBox: { backgroundColor: '#fdf2f5' },
  aadhaarIconBox: { backgroundColor: '#eff6ff' },
  itemTitle: { color: '#111', fontSize: 15, fontFamily: 'Outfit-ExtraBold' },
  itemSub: { marginTop: 3, color: '#777', fontSize: 12, fontFamily: 'Outfit-Medium' },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusVerified: { backgroundColor: '#e9f8ee' },
  statusPending: { backgroundColor: '#fff7e6' },
  statusText: { fontSize: 11, fontFamily: 'Outfit-ExtraBold' },
  statusVerifiedText: { color: '#1a7f37' },
  statusPendingText: { color: '#9a6700' },
  actions: {
    paddingHorizontal: 20,
    paddingTop: 2,
    paddingBottom: 18,
    gap: 10,
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: '#D20236',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  disabledBtn: { backgroundColor: '#d7d7d7' },
  nextStepBtn: {
    borderWidth: 3,
    borderColor: '#FFE1E8',
    shadowColor: '#D20236',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  primaryText: { color: '#fff', fontSize: 15, fontFamily: 'Outfit-ExtraBold' },
  secondaryBtn: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  secondaryDisabledBtn: { backgroundColor: '#f3f3f3' },
  secondaryText: { color: '#333', fontSize: 15, fontFamily: 'Outfit-ExtraBold' },
  secondaryDisabledText: { color: '#aaa' },
  shareBtn: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eee',
    backgroundColor: '#fafafa',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  shareText: { color: '#555', fontSize: 13, fontFamily: 'Outfit-Bold' },
});
