import { Document, Font, G, Page, Path, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import type { InvoiceOut } from "@/store/autorentApi";
import { BRAND_PATHS, BRAND_VIEWBOX, LIGHTS } from "@/app/components/BrandMark";
import { pluralLt } from "@/features/catalog/catalog";
import { formatMoney } from "@/features/reservations/format";
import { SLOGAN } from "@/utils/brand";

Font.register({
  family: "Roboto",
  fonts: [
    { src: "/fonts/Roboto-Regular.ttf", fontWeight: "normal" },
    { src: "/fonts/Roboto-Bold.ttf", fontWeight: "bold" },
  ],
});
// Be šito ilgi lietuviški žodžiai būtų skaidomi pagal anglų kalbos kėlimo taisykles.
Font.registerHyphenationCallback((word) => [word]);

// Lapas taupo dažus: baltas fonas, juodas tekstas, plonos linijos. Spalvoti tik logotipo žibintai, todėl nespalvotas spaudinys atrodo taip pat.
const INK = "#000000";
const LOGO_HEIGHT = 20;

const s = StyleSheet.create({
  page: { fontFamily: "Roboto", fontSize: 10, lineHeight: 1.45, color: INK, backgroundColor: "#FFFFFF", paddingVertical: 44, paddingHorizontal: 48 },
  bold: { fontWeight: "bold" },
  row: { flexDirection: "row", justifyContent: "space-between" },
  logo: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontSize: 15, fontWeight: "bold", letterSpacing: 4, lineHeight: 1 },
  slogan: { fontSize: 8.5, marginTop: 7 },
  title: { fontSize: 14, fontWeight: "bold", lineHeight: 1, marginBottom: 7 },
  parties: { flexDirection: "row", gap: 32, marginTop: 32, marginBottom: 28 },
  party: { flex: 1 },
  label: { fontSize: 8.5, marginBottom: 3 },
  line: { flexDirection: "row", paddingVertical: 7, borderBottomWidth: 0.5, borderBottomColor: INK },
  head: { fontSize: 8.5, paddingVertical: 5, borderTopWidth: 0.5, borderTopColor: INK },
  description: { flex: 1, paddingRight: 12 },
  quantity: { width: 70, textAlign: "right" },
  money: { width: 85, textAlign: "right" },
  detail: { fontSize: 8.5 },
  total: { flexDirection: "row", justifyContent: "flex-end", alignItems: "baseline", gap: 24, marginTop: 12, fontSize: 13, fontWeight: "bold" },
  notes: { marginTop: 32, gap: 3 },
});

function Logo() {
  const pair = (d: string, fill: string) => (
    <>
      <Path d={d} fill={fill} />
      <G transform="translate(804, 0) scale(-1, 1)"><Path d={d} fill={fill} /></G>
    </>
  );
  return (
    <Svg viewBox={BRAND_VIEWBOX} style={{ height: LOGO_HEIGHT, width: (LOGO_HEIGHT * 804) / 284 }}>
      <Path d={BRAND_PATHS.roof} fill={INK} />
      <Path d={BRAND_PATHS.hood} fill={INK} />
      {pair(BRAND_PATHS.mirror, INK)}
      {pair(BRAND_PATHS.light, LIGHTS.sky)}
    </Svg>
  );
}

const quantityLabel = (quantity: number, unit: string) =>
  `${quantity} ${unit === "para" ? pluralLt(quantity, "para", "paros", "parų") : unit}`;

// Vieno A4 lapo sąskaita. Visas turinys ateina iš serverio (invoice.duomenys), todėl pakartotinai atspausdinta sąskaita nesikeičia.
export default function InvoicePdfDocument({ invoice }: { invoice: InvoiceOut }) {
  const details = invoice.duomenys;
  const seller = details.pardavejas;
  return (
    <Document title={`AutoRent sąskaita faktūra ${details.serija} ${invoice.invoice_id}`} author="AutoRent" language="lt">
      <Page size="A4" style={s.page}>
        <View style={s.row}>
          <View>
            <View style={s.logo}>
              <Logo />
              <Text style={s.name}>AUTORENT</Text>
            </View>
            <Text style={s.slogan}>{SLOGAN}</Text>
          </View>
          <View>
            <Text style={s.title}>SĄSKAITA FAKTŪRA</Text>
            <Text>Serija {details.serija} Nr. {invoice.invoice_id}</Text>
            <Text>Išrašyta {invoice.invoice_date}</Text>
          </View>
        </View>

        <View style={s.parties}>
          <View style={s.party}>
            <Text style={s.label}>Pardavėjas</Text>
            <Text style={s.bold}>{seller.pavadinimas}</Text>
            <Text>Įmonės kodas {seller.imones_kodas}</Text>
            <Text>{seller.pvm}</Text>
            <Text>{seller.adresas}</Text>
            <Text>{seller.telefonas}, {seller.el_pastas}</Text>
          </View>
          <View style={s.party}>
            <Text style={s.label}>Pirkėjas</Text>
            <Text style={s.bold}>{invoice.client_first_name} {invoice.client_last_name}</Text>
            <Text>Užsakymo Nr. {invoice.order_id}</Text>
          </View>
        </View>

        <View style={[s.line, s.head]}>
          <Text style={s.description}>Aprašymas</Text>
          <Text style={s.quantity}>Kiekis</Text>
          <Text style={s.money}>Kaina</Text>
          <Text style={s.money}>Suma</Text>
        </View>
        {details.eilutes.map((line, index) => (
          <View key={index} style={s.line} wrap={false}>
            <View style={s.description}>
              <Text>{line.pavadinimas}</Text>
              {index === 0 && (
                <Text style={s.detail}>
                  {details.automobilis}, {details.valstybinis_numeris}, {details.nuo} – {details.iki}
                </Text>
              )}
            </View>
            <Text style={s.quantity}>{quantityLabel(line.kiekis, line.vienetas)}</Text>
            <Text style={s.money}>{formatMoney(line.kaina)}</Text>
            <Text style={s.money}>{formatMoney(line.suma)}</Text>
          </View>
        ))}
        <View style={s.total}>
          <Text>Iš viso</Text>
          <Text>{formatMoney(Number(invoice.total))}</Text>
        </View>

        <View style={s.notes}>
          <Text>{details.apmokejimas}</Text>
          <Text>
            {details.salygos
              ? `Nuomos sąlygos: versija ${details.salygos.versija}, priimta ${details.salygos.priimta}, autorent.lt/nuomos-taisykles`
              : "Nuomos sąlygos: autorent.lt/nuomos-taisykles"}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
