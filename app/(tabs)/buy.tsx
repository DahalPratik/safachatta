import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  Modal,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';
import { TabScreenLayout } from '@/components/TabScreenLayout';

type Category = 'manure' | 'recyclables';

interface Product {
  id: string;
  name: string;
  category: Category;
  price: string;
  unit: string;
  description: string;
  icon: string;
  inStock: boolean;
}

const PRODUCTS: Product[] = [
  {
    id: 'compost-manure',
    name: 'Organic Compost Manure',
    category: 'manure',
    price: 'Rs. 80',
    unit: 'per kg',
    description: 'Rich organic compost made from kitchen and garden waste. Perfect for vegetables and flowers.',
    icon: 'eco',
    inStock: true,
  },
  {
    id: 'vermicompost',
    name: 'Vermicompost',
    category: 'manure',
    price: 'Rs. 120',
    unit: 'per kg',
    description: 'Earthworm-processed manure packed with nutrients. Ideal for organic farming.',
    icon: 'grass',
    inStock: true,
  },
  {
    id: 'neem-cake',
    name: 'Neem Cake Manure',
    category: 'manure',
    price: 'Rs. 60',
    unit: 'per kg',
    description: 'Natural pest-repellent manure. Enriches soil and protects plants from nematodes.',
    icon: 'park',
    inStock: true,
  },
  {
    id: 'vermiwash',
    name: 'Vermiwash Liquid',
    category: 'manure',
    price: 'Rs. 150',
    unit: 'per litre',
    description: 'Liquid fertiliser collected from vermicompost beds. Great for foliar spray.',
    icon: 'water-drop',
    inStock: false,
  },
  {
    id: 'pet-bottles',
    name: 'PET Plastic Bottles',
    category: 'recyclables',
    price: 'Rs. 30',
    unit: 'per kg',
    description: 'Clean, sorted PET bottles. Accepted for recycling — water, soda, and juice bottles.',
    icon: 'local-drink',
    inStock: true,
  },
  {
    id: 'newspaper',
    name: 'Old Newspapers',
    category: 'recyclables',
    price: 'Rs. 15',
    unit: 'per kg',
    description: 'Dry newspapers and magazines. Keep them separate from wet or glossy paper.',
    icon: 'description',
    inStock: true,
  },
  {
    id: 'cardboard',
    name: 'Cardboard Boxes',
    category: 'recyclables',
    price: 'Rs. 10',
    unit: 'per kg',
    description: 'Flattened cardboard and cartons. Remove tape and staples for best price.',
    icon: 'inventory-2',
    inStock: true,
  },
  {
    id: 'glass-bottles',
    name: 'Glass Bottles & Jars',
    category: 'recyclables',
    price: 'Rs. 5',
    unit: 'per kg',
    description: 'Clear, green, and brown glass. Rinse before dropping off.',
    icon: 'emoji_events',
    inStock: true,
  },
  {
    id: 'aluminium-cans',
    name: 'Aluminium Cans',
    category: 'recyclables',
    price: 'Rs. 100',
    unit: 'per kg',
    description: 'Beverage cans and clean aluminium. High recycling value — don\'t toss them!',
    icon: 'blur-on',
    inStock: true,
  },
  {
    id: 'scrap-metal',
    name: 'Mixed Scrap Metal',
    category: 'recyclables',
    price: 'Rs. 45',
    unit: 'per kg',
    description: 'Iron, steel, and mixed metals. Accepted at facility collection points.',
    icon: 'settings',
    inStock: false,
  },
];

const CATEGORIES: { id: Category; label: string; icon: string }[] = [
  { id: 'manure', label: 'Manure & Compost', icon: 'spa' },
  { id: 'recyclables', label: 'Recyclable Items', icon: 'recycling' },
];

export default function BuyScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const [activeCategory, setActiveCategory] = useState<Category>('manure');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);

  const filteredProducts = PRODUCTS.filter((p) => p.category === activeCategory);

  const handleProductPress = (product: Product) => {
    setSelectedProduct(product);
    setDetailVisible(true);
  };

  return (
    <TabScreenLayout activeTab="buy">
      <View style={styles.content}>
        {/* Category Tabs */}
        <View style={styles.categoryRow}>
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setActiveCategory(cat.id)}
                style={[
                  styles.categoryTab,
                  {
                    backgroundColor: isActive ? colors.primary : colors.surfaceContainerLow,
                    borderColor: isActive ? colors.primary : colors.outlineVariant,
                  },
                ]}
                android_ripple={{ color: isActive ? colors.primaryContainer : colors.surfaceContainerHigh }}
              >
                <MaterialIcons
                  name={cat.icon as any}
                  size={18}
                  color={isActive ? colors.onPrimary : colors.onSurfaceVariant}
                />
                <Text
                  style={[
                    styles.categoryLabel,
                    { color: isActive ? colors.onPrimary : colors.onSurface },
                  ]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Info Banner */}
        <View style={[styles.infoBanner, { backgroundColor: `${colors.primaryContainer}60`, borderColor: colors.primary }]}>
          <MaterialIcons name="info-outline" size={16} color={colors.primary} />
          <Text style={[styles.infoBannerText, { color: colors.primary }]}>
            {activeCategory === 'manure'
              ? 'Manure produced from your own waste — buy it back at subsidised rates!'
              : 'Sell your sorted recyclables or buy pre-sorted material from us.'}
          </Text>
        </View>

        {/* Products */}
        <View style={styles.productList}>
          {filteredProducts.map((product) => (
            <Pressable
              key={product.id}
              style={[
                styles.productCard,
                {
                  backgroundColor: colors.surfaceContainerLowest,
                  borderColor: colors.outlineVariant,
                  opacity: product.inStock ? 1 : 0.6,
                },
              ]}
              onPress={() => handleProductPress(product)}
              android_ripple={{ color: colors.surfaceContainerHigh }}
            >
              <View style={[styles.productIcon, { backgroundColor: activeCategory === 'manure' ? colors.tertiaryContainer : colors.secondaryContainer }]}>
                <MaterialIcons
                  name={product.icon as any}
                  size={24}
                  color={activeCategory === 'manure' ? colors.onTertiaryContainer : colors.onSecondaryContainer}
                />
              </View>
              <View style={styles.productInfo}>
                <View style={styles.productTitleRow}>
                  <Text style={[styles.productName, { color: colors.onSurface }]} numberOfLines={1}>
                    {product.name}
                  </Text>
                  {!product.inStock && (
                    <View style={[styles.outOfStockBadge, { backgroundColor: colors.errorContainer }]}>
                      <Text style={[styles.outOfStockText, { color: colors.onErrorContainer }]}>Soon</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.productDesc, { color: colors.onSurfaceVariant }]} numberOfLines={2}>
                  {product.description}
                </Text>
              </View>
              <View style={styles.priceBlock}>
                <Text style={[styles.productPrice, { color: colors.primary }]}>{product.price}</Text>
                <Text style={[styles.productUnit, { color: colors.onSurfaceVariant }]}>{product.unit}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>

      {/* ──────────── Product Detail Modal ──────────── */}
      <Modal visible={detailVisible} transparent animationType="fade" onRequestClose={() => setDetailVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setDetailVisible(false)}>
          <Pressable style={[styles.modalSheet, { backgroundColor: colors.surfaceContainerLowest }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <View style={[styles.modalHeaderIcon, { backgroundColor: selectedProduct?.category === 'manure' ? colors.tertiaryContainer : colors.secondaryContainer }]}>
                  <MaterialIcons
                    name={(selectedProduct?.icon ?? 'info') as any}
                    size={18}
                    color={selectedProduct?.category === 'manure' ? colors.onTertiaryContainer : colors.onSecondaryContainer}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.modalTitle, { color: colors.onSurface }]}>{selectedProduct?.name}</Text>
                  <Text style={[styles.modalSubtitle, { color: colors.onSurfaceVariant }]}>
                    {selectedProduct?.category === 'manure' ? 'Manure & Compost' : 'Recyclable Item'}
                  </Text>
                </View>
              </View>
              <Pressable onPress={() => setDetailVisible(false)} hitSlop={8} style={styles.modalCloseBtn}>
                <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              <Text style={[styles.detailDesc, { color: colors.onSurfaceVariant }]}>{selectedProduct?.description}</Text>

              <View style={[styles.priceRow, { backgroundColor: `${colors.primaryContainer}30` }]}>
                <Text style={[styles.detailPriceLabel, { color: colors.onSurfaceVariant }]}>Price</Text>
                <View style={styles.detailPriceRight}>
                  <Text style={[styles.detailPrice, { color: colors.primary }]}>{selectedProduct?.price}</Text>
                  <Text style={[styles.detailUnit, { color: colors.onSurfaceVariant }]}>{selectedProduct?.unit}</Text>
                </View>
              </View>

              {!selectedProduct?.inStock && (
                <View style={[styles.outOfStockBanner, { backgroundColor: `${colors.errorContainer}30` }]}>
                  <MaterialIcons name="schedule" size={16} color={colors.error} />
                  <Text style={[styles.outOfStockBannerText, { color: colors.error }]}>
                    Currently out of stock. Expected restock in 3–5 days.
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.modalFooter}>
              <Pressable
                style={[
                  styles.primaryBtn,
                  {
                    backgroundColor: selectedProduct?.inStock ? colors.primary : colors.surfaceContainerHigh,
                  },
                ]}
                android_ripple={{ color: colors.surfaceTint }}
                disabled={!selectedProduct?.inStock}
                onPress={() => {
                  setDetailVisible(false);
                  Alert.alert(
                    'Order Placed',
                    `${selectedProduct?.name} has been added to your order. We'll notify you when it's ready for pickup.`
                  );
                }}
              >
                <MaterialIcons name="shopping-cart" size={18} color={selectedProduct?.inStock ? colors.onPrimary : colors.outline} />
                <Text style={[styles.primaryBtnText, { color: selectedProduct?.inStock ? colors.onPrimary : colors.outline }]}>
                  {selectedProduct?.inStock ? 'Place Order' : 'Notify When Available'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </TabScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  categoryTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  productList: {
    gap: 10,
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  productIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  productInfo: {
    flex: 1,
    gap: 2,
  },
  productTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  outOfStockBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  outOfStockText: {
    fontSize: 10,
    fontWeight: '600',
  },
  productDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  priceBlock: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  productPrice: {
    fontSize: 15,
    fontWeight: '700',
  },
  productUnit: {
    fontSize: 11,
    fontWeight: '500',
  },

  /* ── Modal ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalSheet: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 32,
    elevation: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 16,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  modalHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: '600' },
  modalSubtitle: { fontSize: 12, marginTop: 1 },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 14,
  },
  detailDesc: {
    fontSize: 14,
    lineHeight: 20,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 10,
  },
  detailPriceLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  detailPriceRight: {
    alignItems: 'flex-end',
  },
  detailPrice: {
    fontSize: 18,
    fontWeight: '700',
  },
  detailUnit: {
    fontSize: 12,
    fontWeight: '500',
  },
  outOfStockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
  },
  outOfStockBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  modalFooter: {
    padding: 16,
    paddingTop: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
