import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import {
  MARKETS,
  PRODUCTS,
  type Locale,
  type MarketCode,
} from './catalog';

type Tab = 'website' | 'orders';

const COPY = {
  es: {
    websiteTab: 'Sitio',
    ordersTab: 'Pedidos',
    ordersEyebrow: 'PORTAL COMERCIAL',
    ordersHeading: 'Tu próximo pedido No Pain.',
    ordersDescription:
      'Prepara una solicitud para tu estudio o distribuidora. Confirmaremos precio, envío y disponibilidad antes del pago.',
    marketTitle: 'País de entrega',
    productsTitle: 'Productos',
    nameLabel: 'Nombre de contacto',
    namePlaceholder: 'Tu nombre',
    businessLabel: 'Estudio o distribuidora',
    businessPlaceholder: 'Nombre del negocio',
    deliveryLocationLabel: 'Ciudad o provincia de entrega',
    deliveryLocationPlaceholder: 'Ej. San José',
    requestButton: 'Solicitar pedido',
    emptyOrder: 'Agrega al menos un producto para continuar.',
    paymentTitle: 'Pago después de cotizar',
    paymentDescription:
      'Primero confirmaremos precio, disponibilidad y envío. Una vez aceptada la cotización, el pedido se paga por adelantado. El enlace de pago se enviará después; todavía no se cobra en la app.',
    orderNotice:
      'Esta solicitud no confirma un pedido ni genera un cobro. No Pain confirmará la cotización por WhatsApp; el pago se realizará por adelantado después de que aceptes el precio y el envío.',
    orderSummary: 'Detalle de la solicitud',
    units: 'unidades',
    studio: 'Estudio de tatuaje',
    distributor: 'Distribuidor autorizado',
    requestMessage:
      'Hola, quiero solicitar una cotización para un pedido de No Pain.\n\nPaís: {market}\nCiudad/provincia de entrega: {location}\nTipo de cliente: {buyer}\nContacto: {name}\nNegocio: {business}\n\nProductos:\n{products}\n\nPor favor confirmen precios, disponibilidad y costo de envío. Entiendo que el pago será por adelantado después de aceptar la cotización.',
    missingFields:
      'Completa tu nombre, negocio y ciudad o provincia de entrega para enviar la solicitud.',
    linkErrorTitle: 'No se pudo abrir WhatsApp',
    linkErrorMessage:
      'Inténtalo de nuevo o escribe al +506 8315 1806.',
    webLoading: 'Cargando el sitio No Pain...',
    webError: 'No pudimos cargar el sitio. Revisa tu conexión e inténtalo de nuevo.',
    webPreviewNotice:
      'En esta vista previa, el sitio oficial se abre aparte en el navegador.',
    openWebsite: 'Abrir sitio oficial',
    retry: 'Reintentar',
  },
  en: {
    websiteTab: 'Website',
    ordersTab: 'Orders',
    ordersEyebrow: 'BUSINESS PORTAL',
    ordersHeading: 'Your next No Pain order.',
    ordersDescription:
      'Prepare a request for your studio or distribution business. We will confirm pricing, shipping, and availability before payment.',
    marketTitle: 'Delivery country',
    productsTitle: 'Products',
    nameLabel: 'Contact name',
    namePlaceholder: 'Your name',
    businessLabel: 'Studio or distributor',
    businessPlaceholder: 'Business name',
    deliveryLocationLabel: 'Delivery city or province',
    deliveryLocationPlaceholder: 'e.g. San José',
    requestButton: 'Request an order',
    emptyOrder: 'Add at least one product to continue.',
    paymentTitle: 'Payment after quote',
    paymentDescription:
      'We will first confirm pricing, availability, and shipping. Once you accept the quote, the order is paid upfront. A payment link will follow; the app does not charge you yet.',
    orderNotice:
      'This request does not confirm an order or charge you. No Pain will confirm the quote on WhatsApp; payment is due upfront after you accept the price and shipping.',
    orderSummary: 'Request summary',
    units: 'units',
    studio: 'Tattoo studio',
    distributor: 'Authorized distributor',
    requestMessage:
      'Hello, I would like to request a quote for a No Pain order.\n\nCountry: {market}\nDelivery city/province: {location}\nCustomer type: {buyer}\nContact: {name}\nBusiness: {business}\n\nProducts:\n{products}\n\nPlease confirm pricing, availability, and shipping cost. I understand payment is due upfront after I accept the quote.',
    missingFields:
      'Enter your name, business, and delivery city or province to send the request.',
    linkErrorTitle: 'Could not open WhatsApp',
    linkErrorMessage: 'Try again or contact us at +506 8315 1806.',
    webLoading: 'Loading the No Pain website...',
    webError: 'We could not load the website. Check your connection and try again.',
    webPreviewNotice:
      'In this preview, the official website opens separately in your browser.',
    openWebsite: 'Open official website',
    retry: 'Retry',
  },
} satisfies Record<Locale, Record<string, string>>;

const COLORS = {
  background: '#09090B',
  surface: '#141419',
  surfaceRaised: '#1C1C23',
  border: '#2D2D35',
  text: '#F7F7F8',
  muted: '#A6A6B0',
  accent: '#F04470',
};

export default function App() {
  const [locale, setLocale] = useState<Locale>('es');
  const [tab, setTab] = useState<Tab>(() =>
    Platform.OS === 'web' ? 'orders' : 'website',
  );
  const [marketCode, setMarketCode] = useState<MarketCode>('CR');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [contactName, setContactName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [webViewKey, setWebViewKey] = useState(0);
  const [webViewFailed, setWebViewFailed] = useState(false);

  const copy = COPY[locale];
  const isLocalWebPreview =
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const market = MARKETS[marketCode];
  const buyerType = marketCode === 'CR' ? copy.studio : copy.distributor;
  const totalUnits = Object.values(quantities).reduce(
    (total, quantity) => total + quantity,
    0,
  );

  const changeQuantity = (productId: string, amount: number) => {
    setQuantities((current) => {
      const nextQuantity = Math.max(0, (current[productId] ?? 0) + amount);
      const next = { ...current };

      if (nextQuantity === 0) {
        delete next[productId];
      } else {
        next[productId] = nextQuantity;
      }

      return next;
    });
  };

  const submitOrderRequest = async () => {
    if (
      !contactName.trim() ||
      !businessName.trim() ||
      !deliveryLocation.trim()
    ) {
      Alert.alert(copy.requestButton, copy.missingFields);
      return;
    }

    if (totalUnits === 0) {
      Alert.alert(copy.requestButton, copy.emptyOrder);
      return;
    }

    const productLines = PRODUCTS.filter(
      (product) => (quantities[product.id] ?? 0) > 0,
    )
      .map(
        (product) =>
          `• ${product.name}: ${quantities[product.id]} ${copy.units}`,
      )
      .join('\n');

    const message = copy.requestMessage
      .replace('{market}', market.name[locale])
      .replace('{location}', deliveryLocation.trim())
      .replace('{buyer}', buyerType)
      .replace('{name}', contactName.trim())
      .replace('{business}', businessName.trim())
      .replace('{products}', productLines);

    try {
      await Linking.openURL(
        `https://wa.me/50683151806?text=${encodeURIComponent(message)}`,
      );
    } catch {
      Alert.alert(copy.linkErrorTitle, copy.linkErrorMessage);
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        Platform.OS === 'web' && styles.webPreviewStage,
      ]}
    >
      <View
        style={[
          styles.appShell,
          Platform.OS === 'web' && styles.webPhoneFrame,
        ]}
      >
        <StatusBar
          barStyle="light-content"
          backgroundColor={COLORS.background}
        />

      <View
        style={[
          styles.websitePanel,
          tab !== 'website' && styles.hiddenPanel,
        ]}
      >
        {Platform.OS === 'web' && isLocalWebPreview ? (
          <iframe
            title={`No Pain ${copy.websiteTab}`}
            src={`http://127.0.0.1:8766/${locale}`}
            allow="autoplay; fullscreen"
            style={{
              border: 0,
              display: 'block',
              height: '100%',
              width: '100%',
            }}
          />
        ) : Platform.OS === 'web' ? (
          <View style={styles.webPreviewFallback}>
            <Text style={styles.webPreviewTitle}>{copy.websiteTab}</Text>
            <Text style={styles.webPreviewText}>{copy.webPreviewNotice}</Text>
            <a
              href={`https://www.numbynopain.com/${locale}`}
              target="_blank"
              rel="noreferrer"
              style={styles.webPreviewLink}
            >
              {copy.openWebsite}
            </a>
          </View>
        ) : webViewFailed ? (
          <View style={styles.webError}>
            <Text style={styles.webErrorText}>{copy.webError}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setWebViewFailed(false);
                setWebViewKey((key) => key + 1);
              }}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>{copy.retry}</Text>
            </Pressable>
          </View>
        ) : (
          <WebView
            key={`${locale}-${webViewKey}`}
            source={{ uri: `https://www.numbynopain.com/${locale}` }}
            style={styles.webView}
            allowsFullscreenVideo
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            startInLoadingState
            renderLoading={() => (
              <View style={styles.webLoading}>
                <Text style={styles.webLoadingText}>{copy.webLoading}</Text>
              </View>
            )}
            onLoadStart={() => setWebViewFailed(false)}
            onError={() => setWebViewFailed(true)}
            allowsBackForwardNavigationGestures
            setSupportMultipleWindows={false}
          />
        )}
      </View>

      {tab === 'orders' && (
        <>
          <View style={styles.languageRow}>
            <Image
              source={require('./assets/nopain-logo.webp')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="No Pain Numbing"
            />
            <View style={styles.languageSwitch}>
              {(['es', 'en'] as const).map((language) => (
                <Pressable
                  key={language}
                  accessibilityRole="button"
                  accessibilityState={{ selected: locale === language }}
                  onPress={() => setLocale(language)}
                  style={[
                    styles.languageOption,
                    locale === language && styles.languageOptionSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.languageText,
                      locale === language && styles.languageTextSelected,
                    ]}
                  >
                    {language.toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <KeyboardAvoidingView
            style={styles.ordersPanel}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              style={styles.ordersScroll}
              contentContainerStyle={styles.ordersContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
            <View style={styles.hero}>
              <Text style={styles.eyebrow}>{copy.ordersEyebrow}</Text>
              <Text style={styles.heading}>{copy.ordersHeading}</Text>
              <Text style={styles.introduction}>
                {copy.ordersDescription}
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>{copy.marketTitle}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.marketList}
              >
                {Object.values(MARKETS).map((item) => {
                  const isSelected = item.code === marketCode;
                  return (
                    <Pressable
                      key={item.code}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => setMarketCode(item.code)}
                      style={[
                        styles.marketOption,
                        isSelected && styles.marketOptionSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.marketCode,
                          isSelected && styles.marketCodeSelected,
                        ]}
                      >
                        {item.code}
                      </Text>
                      <Text style={styles.marketName}>
                        {item.name[locale]}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.profileCard}>
              <View style={styles.profileIcon}>
                <Text style={styles.profileIconText}>
                  {marketCode === 'CR' ? 'ST' : 'D'}
                </Text>
              </View>
              <View style={styles.profileCopy}>
                <Text style={styles.profileLabel}>{copy.ordersEyebrow}</Text>
                <Text style={styles.profileValue}>{buyerType}</Text>
              </View>
              <Text style={styles.marketBadgeText}>{market.code}</Text>
            </View>

            <View style={styles.productsHeader}>
              <Text style={styles.productsTitle}>{copy.productsTitle}</Text>
              <Text style={styles.productCount}>
                {String(totalUnits).padStart(2, '0')}
              </Text>
            </View>

            {PRODUCTS.map((product) => {
              const quantity = quantities[product.id] ?? 0;
              return (
                <View key={product.id} style={styles.productRow}>
                  <Image
                    source={product.image}
                    style={styles.productImage}
                    resizeMode="cover"
                  />
                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>{product.name}</Text>
                    <Text style={styles.productSummary}>
                      {product.summary[locale]}
                    </Text>
                  </View>
                  <View style={styles.quantityControls}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove one ${product.name}`}
                      onPress={() => changeQuantity(product.id, -1)}
                      style={styles.quantityButton}
                    >
                      <Text style={styles.quantityButtonText}>−</Text>
                    </Pressable>
                    <Text style={styles.quantity}>{quantity}</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Add one ${product.name}`}
                      onPress={() => changeQuantity(product.id, 1)}
                      style={styles.quantityButton}
                    >
                      <Text style={styles.quantityButtonText}>+</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}

            <View style={styles.form}>
              <Text style={styles.sectionLabel}>{copy.orderSummary}</Text>
              <Text style={styles.inputLabel}>{copy.nameLabel}</Text>
              <TextInput
                autoCapitalize="words"
                onChangeText={setContactName}
                placeholder={copy.namePlaceholder}
                placeholderTextColor={COLORS.muted}
                style={styles.input}
                value={contactName}
              />
              <Text style={styles.inputLabel}>{copy.businessLabel}</Text>
              <TextInput
                autoCapitalize="words"
                onChangeText={setBusinessName}
                placeholder={copy.businessPlaceholder}
                placeholderTextColor={COLORS.muted}
                style={styles.input}
                value={businessName}
              />
              <Text style={styles.inputLabel}>
                {copy.deliveryLocationLabel}
              </Text>
              <TextInput
                autoCapitalize="words"
                onChangeText={setDeliveryLocation}
                placeholder={copy.deliveryLocationPlaceholder}
                placeholderTextColor={COLORS.muted}
                style={styles.input}
                value={deliveryLocation}
              />
            </View>

            <View style={styles.paymentCard}>
              <View style={styles.paymentHeading}>
                <Text style={styles.paymentLock}>◇</Text>
                <Text style={styles.paymentTitle}>{copy.paymentTitle}</Text>
                <Text style={styles.paymentPending}>···</Text>
              </View>
              <Text style={styles.paymentDescription}>
                {copy.paymentDescription}
              </Text>
            </View>

            <Text style={styles.orderNotice}>{copy.orderNotice}</Text>

            {totalUnits > 0 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void submitOrderRequest()}
                style={styles.requestButton}
              >
                <Text style={styles.requestButtonText}>
                  {copy.requestButton}
                </Text>
                <Text style={styles.requestButtonArrow}>↗</Text>
              </Pressable>
            ) : (
              <Text style={styles.emptyOrder}>{copy.emptyOrder}</Text>
            )}
            </ScrollView>
          </KeyboardAvoidingView>
        </>
      )}

      <View style={styles.tabBar}>
        <TabButton
          active={tab === 'website'}
          label={copy.websiteTab}
          onPress={() => setTab('website')}
          symbol="⌂"
        />
        <TabButton
          active={tab === 'orders'}
          label={copy.ordersTab}
          onPress={() => setTab('orders')}
          symbol="▤"
          badge={totalUnits > 0 ? totalUnits : undefined}
        />
      </View>
      </View>
    </SafeAreaView>
  );
}

function TabButton({
  active,
  badge,
  label,
  onPress,
  symbol,
}: {
  active: boolean;
  badge?: number;
  label: string;
  onPress: () => void;
  symbol: string;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={styles.tab}
    >
      <View style={styles.tabIconWrap}>
        <Text style={[styles.tabSymbol, active && styles.tabSymbolActive]}>
          {symbol}
        </Text>
        {badge !== undefined && (
          <View style={styles.tabBadge}>
            <Text style={styles.tabBadgeText}>{badge}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  webPreviewStage: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    backgroundColor: '#18181D',
  },
  appShell: {
    flex: 1,
    width: '100%',
  },
  webPhoneFrame: {
    width: '100%',
    maxWidth: 430,
    height: 844,
    maxHeight: '100%',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#3A3A43',
    borderRadius: 30,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 28,
    elevation: 12,
  },
  languageRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  logo: {
    width: 132,
    height: 42,
  },
  languageSwitch: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
  },
  languageOption: {
    minWidth: 40,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 9,
  },
  languageOptionSelected: {
    backgroundColor: COLORS.surfaceRaised,
  },
  languageText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  languageTextSelected: {
    color: COLORS.text,
  },
  websitePanel: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: COLORS.background,
  },
  webPreviewFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: COLORS.background,
  },
  webPreviewTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
  },
  webPreviewText: {
    marginTop: 10,
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  webPreviewLink: {
    marginTop: 18,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    textDecorationLine: 'none',
  },
  hiddenPanel: {
    display: 'none',
  },
  webView: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  webLoading: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  webLoadingText: {
    color: COLORS.muted,
    fontSize: 14,
  },
  webError: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  webErrorText: {
    color: COLORS.muted,
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 18,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  ordersPanel: {
    flex: 1,
  },
  ordersScroll: {
    flex: 1,
  },
  ordersContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 26,
  },
  hero: {
    overflow: 'hidden',
    padding: 21,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  eyebrow: {
    color: COLORS.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  heading: {
    marginTop: 12,
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '900',
    lineHeight: 32,
  },
  introduction: {
    marginTop: 10,
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  section: {
    marginTop: 24,
  },
  sectionLabel: {
    marginBottom: 11,
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  marketList: {
    gap: 9,
    paddingRight: 18,
  },
  marketOption: {
    minWidth: 105,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
  },
  marketOptionSelected: {
    borderColor: COLORS.accent,
    backgroundColor: '#24131A',
  },
  marketCode: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  marketCodeSelected: {
    color: COLORS.accent,
  },
  marketName: {
    marginTop: 4,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
    padding: 13,
    borderRadius: 15,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  profileIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#2B1720',
  },
  profileIconText: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '900',
  },
  profileCopy: {
    flex: 1,
    marginLeft: 11,
  },
  profileLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  profileValue: {
    marginTop: 4,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  marketBadgeText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },
  productsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 11,
  },
  productsTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
  },
  productCount: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    padding: 10,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  productImage: {
    width: 64,
    height: 72,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceRaised,
  },
  productInfo: {
    flex: 1,
    marginHorizontal: 10,
  },
  productName: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },
  productSummary: {
    marginTop: 5,
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 14,
  },
  quantityControls: {
    alignItems: 'center',
    gap: 5,
  },
  quantityButton: {
    width: 29,
    height: 29,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: COLORS.surfaceRaised,
  },
  quantityButtonText: {
    color: COLORS.text,
    fontSize: 18,
    lineHeight: 21,
    fontWeight: '600',
  },
  quantity: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
  form: {
    marginTop: 19,
  },
  inputLabel: {
    marginBottom: 7,
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    marginBottom: 14,
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    color: COLORS.text,
    fontSize: 14,
  },
  paymentCard: {
    marginTop: 1,
    padding: 15,
    borderRadius: 15,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  paymentHeading: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentLock: {
    color: COLORS.accent,
    fontSize: 19,
    fontWeight: '800',
  },
  paymentTitle: {
    flex: 1,
    marginLeft: 9,
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  paymentPending: {
    color: COLORS.accent,
    fontSize: 18,
    fontWeight: '900',
  },
  paymentDescription: {
    marginTop: 8,
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  orderNotice: {
    marginTop: 15,
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
  },
  requestButton: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 17,
    paddingHorizontal: 16,
    borderRadius: 13,
    backgroundColor: COLORS.accent,
  },
  requestButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  requestButtonArrow: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '700',
  },
  emptyOrder: {
    marginTop: 17,
    padding: 14,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
  },
  tabBar: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  tab: {
    minWidth: 92,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabIconWrap: {
    position: 'relative',
  },
  tabSymbol: {
    color: COLORS.muted,
    fontSize: 21,
    lineHeight: 25,
  },
  tabSymbolActive: {
    color: COLORS.accent,
  },
  tabLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: COLORS.text,
  },
  tabBadge: {
    position: 'absolute',
    top: -3,
    right: -10,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: COLORS.accent,
  },
  tabBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
});
