import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FavoritePlace, useFavorites } from "@/context/FavoritesContext";
import { useNavigation } from "@/context/NavigationContext";
import { useVoice } from "@/context/VoiceContext";
import { useColors } from "@/hooks/useColors";

function AddEditModal({
  visible,
  onClose,
  onSave,
  initial,
}: {
  visible: boolean;
  onClose: () => void;
  onSave: (name: string, address: string) => void;
  initial?: FavoritePlace | null;
}) {
  const colors = useColors();
  const [name, setName] = useState(initial?.name ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");

  React.useEffect(() => {
    if (visible) {
      setName(initial?.name ?? "");
      setAddress(initial?.address ?? "");
    }
  }, [visible, initial]);

  const handleSave = useCallback(() => {
    if (!name.trim()) return;
    onSave(name.trim(), address.trim());
  }, [name, address, onSave]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.modalContainer, { backgroundColor: colors.background }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>
            {initial ? "Modifier le lieu" : "Ajouter un lieu"}
          </Text>
          <TouchableOpacity onPress={onClose} accessibilityLabel="Fermer">
            <Ionicons name="close" size={24} color={colors.foreground} />
          </TouchableOpacity>
        </View>

        <View style={styles.modalBody}>
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
              Nom du lieu *
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ex: Maison, Pharmacie, Travail..."
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.fieldInput,
                { color: colors.foreground, backgroundColor: colors.card, borderColor: colors.border },
              ]}
              autoFocus
              accessibilityLabel="Nom du lieu"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
              Adresse
            </Text>
            <TextInput
              value={address}
              onChangeText={setAddress}
              placeholder="Ex: 12 rue de la Paix, Paris..."
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.fieldInput,
                { color: colors.foreground, backgroundColor: colors.card, borderColor: colors.border },
              ]}
              accessibilityLabel="Adresse du lieu"
            />
          </View>

          <TouchableOpacity
            style={[
              styles.saveBtn,
              { backgroundColor: name.trim() ? colors.primary : colors.border },
            ]}
            onPress={handleSave}
            disabled={!name.trim()}
            accessibilityLabel="Enregistrer le lieu"
            accessibilityRole="button"
          >
            <Ionicons
              name="checkmark"
              size={20}
              color={name.trim() ? colors.primaryForeground : colors.mutedForeground}
            />
            <Text
              style={[
                styles.saveBtnText,
                { color: name.trim() ? colors.primaryForeground : colors.mutedForeground },
              ]}
            >
              Enregistrer
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function FavoriteItem({
  item,
  onNavigate,
  onEdit,
  onDelete,
}: {
  item: FavoritePlace;
  onNavigate: (item: FavoritePlace) => void;
  onEdit: (item: FavoritePlace) => void;
  onDelete: (item: FavoritePlace) => void;
}) {
  const colors = useColors();

  return (
    <View style={[styles.itemCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <TouchableOpacity
        style={styles.itemMain}
        onPress={() => onNavigate(item)}
        accessibilityLabel={`Naviguer vers ${item.name}`}
        accessibilityRole="button"
      >
        <View style={[styles.itemIcon, { backgroundColor: colors.primary + "20" }]}>
          <Ionicons name="star" size={20} color={colors.primary} />
        </View>
        <View style={styles.itemText}>
          <Text style={[styles.itemName, { color: colors.foreground }]} numberOfLines={1}>
            {item.name}
          </Text>
          {item.address ? (
            <Text style={[styles.itemAddress, { color: colors.mutedForeground }]} numberOfLines={1}>
              {item.address}
            </Text>
          ) : null}
        </View>
        <View style={[styles.navBtn, { backgroundColor: colors.primary }]}>
          <Ionicons name="navigate" size={18} color={colors.primaryForeground} />
        </View>
      </TouchableOpacity>

      <View style={[styles.itemActions, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={styles.itemActionBtn}
          onPress={() => onEdit(item)}
          accessibilityLabel={`Modifier ${item.name}`}
        >
          <Ionicons name="pencil-outline" size={18} color={colors.mutedForeground} />
          <Text style={[styles.itemActionText, { color: colors.mutedForeground }]}>
            Modifier
          </Text>
        </TouchableOpacity>
        <View style={[styles.actionDivider, { backgroundColor: colors.border }]} />
        <TouchableOpacity
          style={styles.itemActionBtn}
          onPress={() => onDelete(item)}
          accessibilityLabel={`Supprimer ${item.name}`}
        >
          <Ionicons name="trash-outline" size={18} color={colors.destructive} />
          <Text style={[styles.itemActionText, { color: colors.destructive }]}>
            Supprimer
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function FavoritesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { favorites, addFavorite, removeFavorite, updateFavorite } = useFavorites();
  const { startNavigation } = useNavigation();
  const { speak } = useVoice();
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<FavoritePlace | null>(null);

  const handleNavigate = useCallback(
    (item: FavoritePlace) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      startNavigation(item.address || item.name);
      speak(`Navigation vers ${item.name} démarrée.`, true);
      router.push("/(tabs)/navigate");
    },
    [startNavigation, speak]
  );

  const handleEdit = useCallback((item: FavoritePlace) => {
    setEditingItem(item);
    setShowModal(true);
  }, []);

  const handleDelete = useCallback(
    (item: FavoritePlace) => {
      Alert.alert(
        "Supprimer le lieu",
        `Voulez-vous supprimer "${item.name}" ?`,
        [
          { text: "Annuler", style: "cancel" },
          {
            text: "Supprimer",
            style: "destructive",
            onPress: () => {
              removeFavorite(item.id);
              speak(`${item.name} supprimé.`, true);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            },
          },
        ]
      );
    },
    [removeFavorite, speak]
  );

  const handleSave = useCallback(
    async (name: string, address: string) => {
      if (editingItem) {
        await updateFavorite(editingItem.id, name, address);
        speak(`${name} mis à jour.`, true);
      } else {
        await addFavorite(name, address);
        speak(`${name} ajouté aux favoris.`, true);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowModal(false);
      setEditingItem(null);
    },
    [editingItem, addFavorite, updateFavorite, speak]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={favorites}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          { paddingTop: 16, paddingBottom: insets.bottom + 100 },
        ]}
        ListHeaderComponent={
          <Text style={[styles.listHeader, { color: colors.mutedForeground }]}>
            {favorites.length} lieu{favorites.length !== 1 ? "x" : ""} enregistré{favorites.length !== 1 ? "s" : ""}
          </Text>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="star-outline" size={64} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              Aucun lieu favori
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
              Enregistrez vos lieux fréquents pour y accéder rapidement.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <FavoriteItem
            item={item}
            onNavigate={handleNavigate}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}
        showsVerticalScrollIndicator={false}
      />

      {/* FAB */}
      <TouchableOpacity
        style={[
          styles.fab,
          { backgroundColor: colors.primary, bottom: insets.bottom + 90 },
        ]}
        onPress={() => {
          setEditingItem(null);
          setShowModal(true);
        }}
        accessibilityLabel="Ajouter un lieu favori"
        accessibilityRole="button"
      >
        <Ionicons name="add" size={28} color={colors.primaryForeground} />
      </TouchableOpacity>

      <AddEditModal
        visible={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingItem(null);
        }}
        onSave={handleSave}
        initial={editingItem}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { paddingHorizontal: 16, gap: 12 },
  listHeader: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  itemCard: {
    borderWidth: 1,
    borderRadius: 18,
    overflow: "hidden",
  },
  itemMain: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
  },
  itemIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  itemText: { flex: 1 },
  itemName: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  itemAddress: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  itemActions: {
    flexDirection: "row",
    borderTopWidth: 1,
  },
  itemActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
  },
  itemActionText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  actionDivider: {
    width: 1,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 80,
    gap: 12,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  emptyDesc: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  modalBody: {
    flex: 1,
    padding: 20,
    gap: 20,
  },
  fieldGroup: { gap: 8 },
  fieldLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  fieldInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 8,
  },
  saveBtnText: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
});
