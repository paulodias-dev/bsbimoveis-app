import { useState, type ReactNode, type ComponentProps } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import {
  Modal,
  Pressable,
  ScrollView,
  View,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Kit";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { colors } from "@/theme/tokens";
import { formatCurrencyValueBR, parseCurrencyInputBR } from "@/utils/brCurrency";
import {
  getAmenities,
  getPropertyCategories,
} from "@/features/properties/propertyService";
import { emptyFilters, purposes, sorts, validate, type Filters } from "./model";
import { useSearch } from "./queries";

type Icon = ComponentProps<typeof Ionicons>["name"];
export type FilterSection =
  | "location"
  | "purpose"
  | "category"
  | "price"
  | "rooms"
  | "area"
  | "amenities"
  | "photos";
export function Chip({
  label,
  active = false,
  onPress,
  icon,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  icon?: Icon;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        minHeight: 44,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        justifyContent: "center",
        paddingHorizontal: 13,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: active ? colors.brand : colors.border,
        backgroundColor: active ? colors.brandSoft : "white",
      }}
    >
      {icon && (
        <Ionicons
          name={icon}
          size={17}
          color={active ? colors.brandDark : colors.textMuted}
        />
      )}
      <Text
        style={{
          fontWeight: "600",
          color: active ? colors.brandDark : colors.text,
          fontSize: 14,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
const row = { flexDirection: "row", flexWrap: "wrap", gap: 8 } as const;
const sections: { id: FilterSection; label: string; icon: Icon }[] = [
  { id: "location", label: "Localização", icon: "location-outline" },
  { id: "purpose", label: "Finalidade", icon: "swap-horizontal-outline" },
  { id: "category", label: "Tipo de imóvel", icon: "business-outline" },
  { id: "price", label: "Preço", icon: "pricetag-outline" },
  { id: "rooms", label: "Quartos, banheiros e vagas", icon: "bed-outline" },
  { id: "area", label: "Área útil", icon: "resize-outline" },
  { id: "amenities", label: "Comodidades", icon: "sparkles-outline" },
  { id: "photos", label: "Fotos", icon: "images-outline" },
];
function SheetFrame({
  close,
  title,
  children,
  footer,
}: {
  close: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Modal transparent animationType="slide" onRequestClose={close}>
      <View
        style={{
          flex: 1,
          backgroundColor: "#15233b66",
          justifyContent: "flex-end",
        }}
      >
        <Pressable
          accessibilityLabel="Fechar painel"
          style={{ flex: 1 }}
          onPress={close}
        />
        <SafeAreaView
          edges={["bottom", "left", "right"]}
          style={{
            height: "91%",
            backgroundColor: "white",
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            overflow: "hidden",
          }}
        >
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <View style={{ alignItems: "center", paddingTop: 8 }}>
              <View
                style={{
                  width: 36,
                  height: 4,
                  borderRadius: 4,
                  backgroundColor: colors.border,
                }}
              />
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text
                accessibilityRole="header"
                style={{ fontSize: 20, fontWeight: "700" }}
              >
                {title}
              </Text>
              <Pressable
                accessibilityLabel="Fechar"
                onPress={close}
                style={{ padding: 10 }}
              >
                <Ionicons name="close" size={22} color={colors.text} />
              </Pressable>
            </View>
            {children}
            {footer && (
              <View
                style={{
                  padding: 12,
                  borderTopWidth: 1,
                  borderColor: colors.border,
                }}
              >
                {footer}
              </View>
            )}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
function Form({
  close,
  initial,
}: {
  close: () => void;
  initial?: FilterSection;
}) {
  const { filters, apply, bounds } = useSearch();
  const [draft, set] = useState(filters);
  const [expanded, expand] = useState<FilterSection | undefined>(initial);
  const [error, setError] = useState("");
  const [resetArea, setResetArea] = useState(false);
  const change = (patch: Partial<Filters>) => {
    set((old) => ({ ...old, ...patch }));
    setError("");
  };
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: getPropertyCategories,
    staleTime: 300000,
  });
  const amenities = useQuery({
    queryKey: ["amenities"],
    queryFn: getAmenities,
    enabled: expanded === "amenities",
    staleTime: 300000,
  });
  function submit() {
    const issue = validate(draft);
    if (issue) {
      setError(issue);
      return;
    }
    const sameLocation =
      draft.state === filters.state &&
      draft.city.trim() === filters.city &&
      draft.neighborhood.trim() === filters.neighborhood;
    apply(
      {
        ...draft,
        q: draft.q.trim(),
        city: draft.city.trim(),
        neighborhood: draft.neighborhood.trim(),
      },
      sameLocation && !resetArea ? bounds : undefined,
    );
    close();
  }
  function field(
    key:
      | "city"
      | "state"
      | "neighborhood"
      | "min_price"
      | "max_price"
      | "min_area"
      | "max_area",
    label: string,
    numeric = false,
  ) {
    const isCurrency = key === "min_price" || key === "max_price";
    const currentValue = draft[key];
    const displayValue = isCurrency
      ? formatCurrencyValueBR(currentValue ? currentValue.replace(",", ".") : null)
      : currentValue;

    return (
      <View style={{ flex: 1, minWidth: 0 }}>
        <TextField
          label={label}
          value={displayValue}
          maxLength={key === "state" ? 2 : isCurrency ? 24 : numeric ? 14 : 120}
          keyboardType={numeric ? "decimal-pad" : "default"}
          autoCapitalize={key === "state" ? "characters" : "words"}
          onChangeText={(v) => {
            if (isCurrency) {
              const amount = parseCurrencyInputBR(v);
              change({ [key]: amount === null ? "" : amount.toFixed(2).replace(".", ",") });
              return;
            }

            change({
              [key]:
                key === "state"
                  ? v.toUpperCase().replace(/[^A-Z]/g, "")
                  : numeric
                    ? v.replace(".", ",")
                    : v,
            });
          }}
        />
      </View>
    );
  }
  function content(id: FilterSection) {
    if (id === "location")
      return (
        <>
          <View style={row}>
            <View style={{ width: 76 }}>{field("state", "UF")}</View>
            {field("city", "Cidade")}
          </View>
          {field("neighborhood", "Bairro")}
        </>
      );
    if (id === "purpose")
      return (
        <View style={row}>
          {(Object.keys(purposes) as (keyof typeof purposes)[]).map((k) => (
            <Chip
              key={k}
              label={purposes[k]}
              active={draft.purpose === k}
              onPress={() => change({ purpose: draft.purpose === k ? "" : k })}
            />
          ))}
        </View>
      );
    if (id === "category")
      return (
        <View style={row}>
          {categories.data?.data.map((c) => (
            <Chip
              key={c.id}
              icon={
                c.slug.includes("casa")
                  ? "home-outline"
                  : c.slug.includes("terreno")
                    ? "map-outline"
                    : "business-outline"
              }
              label={c.name}
              active={draft.category_id === String(c.id)}
              onPress={() =>
                change({
                  category_id:
                    draft.category_id === String(c.id) ? "" : String(c.id),
                })
              }
            />
          ))}
          {categories.isLoading && <Text>Carregando tipos…</Text>}
          {categories.isError && (
            <Chip
              label="Tentar novamente"
              onPress={() => void categories.refetch()}
            />
          )}
        </View>
      );
    if (id === "price" || id === "area")
      return (
        <View style={{ flexDirection: "row", gap: 10 }}>
          {field(
            id === "price" ? "min_price" : "min_area",
            id === "price" ? "Mínimo (R$)" : "Mínimo (m²)",
            true,
          )}
          {field(
            id === "price" ? "max_price" : "max_area",
            id === "price" ? "Máximo (R$)" : "Máximo (m²)",
            true,
          )}
        </View>
      );
    if (id === "rooms")
      return (
        <>
          {(
            ["bedrooms_min", "bathrooms_min", "parking_spaces_min"] as const
          ).map((k, i) => (
            <View key={k} style={{ gap: 6 }}>
              <Text style={{ fontWeight: "600" }}>
                {["Quartos", "Banheiros", "Vagas"][i]}
              </Text>
              <View style={row}>
                {["1", "2", "3", "4", "5"].map((n) => (
                  <Chip
                    key={n}
                    label={n + "+"}
                    active={draft[k] === n}
                    onPress={() => change({ [k]: draft[k] === n ? "" : n })}
                  />
                ))}
              </View>
            </View>
          ))}
        </>
      );
    if (id === "photos")
      return (
        <Chip
          label="Somente com fotos"
          active={draft.has_photos}
          onPress={() => change({ has_photos: !draft.has_photos })}
        />
      );
    return (
      <View style={row}>
        {amenities.data?.data.map((a) => (
          <Chip
            key={a.id}
            label={a.name}
            active={draft.amenity_ids.includes(a.id)}
            onPress={() =>
              change({
                amenity_ids: draft.amenity_ids.includes(a.id)
                  ? draft.amenity_ids.filter((n) => n !== a.id)
                  : [...draft.amenity_ids, a.id],
              })
            }
          />
        ))}
        {amenities.isLoading && <Text>Carregando comodidades…</Text>}
        {amenities.isError && (
          <Chip
            label="Tentar novamente"
            onPress={() => void amenities.refetch()}
          />
        )}
      </View>
    );
  }
  return (
    <SheetFrame
      title="Filtros"
      close={close}
      footer={
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button
            label="Limpar"
            variant="secondary"
            onPress={() => {
              set({ ...emptyFilters, sort: draft.sort });
              setResetArea(true);
              setError("");
            }}
          />
          <Button label="Ver imóveis" style={{ flex: 1 }} onPress={submit} />
        </View>
      }
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
      >
        {(initial
          ? [
              ...sections.filter((s) => s.id === initial),
              ...sections.filter((s) => s.id !== initial),
            ]
          : sections
        ).map((s) => (
          <View
            key={s.id}
            style={{ borderBottomWidth: 1, borderColor: colors.border }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: expanded === s.id }}
              onPress={() => expand(expanded === s.id ? undefined : s.id)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                minHeight: 54,
              }}
            >
              <Ionicons name={s.icon} size={20} color={colors.brandDark} />
              <Text style={{ flex: 1, fontSize: 16, fontWeight: "600" }}>
                {s.label}
              </Text>
              <Ionicons
                name={expanded === s.id ? "chevron-up" : "chevron-down"}
                size={19}
                color={colors.textMuted}
              />
            </Pressable>
            {expanded === s.id && (
              <View style={{ gap: 12, paddingBottom: 16 }}>
                {content(s.id)}
              </View>
            )}
          </View>
        ))}
        {!!error && (
          <Text
            accessibilityRole="alert"
            style={{ color: colors.danger, paddingVertical: 10 }}
          >
            {error}
          </Text>
        )}
      </ScrollView>
    </SheetFrame>
  );
}
export function FilterButton({
  section,
  label,
}: {
  section?: FilterSection;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const filters = useSearch((s) => s.filters);
  const count = Object.entries(filters).filter(
    ([k, v]) =>
      k !== "sort" &&
      (Array.isArray(v)
        ? v.length > 0
        : v !== emptyFilters[k as keyof Filters]),
  ).length;
  const selected =
    section === "category"
      ? !!filters.category_id
      : section === "price"
        ? !!(filters.min_price || filters.max_price)
        : section === "rooms"
          ? !!(
              filters.bedrooms_min ||
              filters.bathrooms_min ||
              filters.parking_spaces_min
            )
          : false;
  const icon: Icon =
    sections.find((s) => s.id === section)?.icon ?? "options-outline";
  return (
    <>
      <Chip
        icon={icon}
        label={label || (count ? "Filtros (" + count + ")" : "Filtros")}
        active={section ? selected : !!count}
        onPress={() => setOpen(true)}
      />
      {open && <Form close={() => setOpen(false)} initial={section} />}
    </>
  );
}
export function SortButton() {
  const [open, setOpen] = useState(false);
  const { filters, apply, bounds } = useSearch();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ordenar resultados"
        onPress={() => setOpen(true)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          minHeight: 44,
          paddingHorizontal: 10,
        }}
      >
        <Ionicons
          name="swap-vertical-outline"
          size={19}
          color={colors.brandDark}
        />
        <Text style={{ fontWeight: "600", color: colors.brandDark }}>
          Ordenar
        </Text>
      </Pressable>
      {open && (
        <SheetFrame title="Ordenar resultados" close={() => setOpen(false)}>
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            {(Object.keys(sorts) as (keyof typeof sorts)[]).map((sort) => (
              <Pressable
                key={sort}
                accessibilityRole="radio"
                accessibilityState={{ checked: filters.sort === sort }}
                onPress={() => {
                  apply({ ...filters, sort }, bounds);
                  setOpen(false);
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  minHeight: 52,
                  borderBottomWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text
                  style={{
                    flex: 1,
                    fontWeight: filters.sort === sort ? "700" : "400",
                  }}
                >
                  {sorts[sort]}
                </Text>
                {filters.sort === sort && (
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color={colors.brand}
                  />
                )}
              </Pressable>
            ))}
          </ScrollView>
        </SheetFrame>
      )}
    </>
  );
}
