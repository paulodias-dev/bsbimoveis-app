import { useEffect, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  View,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import { Text } from "@/components/ui/Kit";
import { colors } from "@/theme/tokens";
import { apiClient } from "@/services/apiClient";
import { emptyFilters, type Filters, type Viewport } from "./model";
import { entryLabel, useSearchHistory } from "./searchHistory";
import { normalizeSearch } from "./searchUi";

const states: Record<string, string> = {
  AC: "Acre",
  AL: "Alagoas",
  AP: "Amapá",
  AM: "Amazonas",
  BA: "Bahia",
  CE: "Ceará",
  DF: "Distrito Federal",
  ES: "Espírito Santo",
  GO: "Goiás",
  MA: "Maranhão",
  MT: "Mato Grosso",
  MS: "Mato Grosso do Sul",
  MG: "Minas Gerais",
  PA: "Pará",
  PB: "Paraíba",
  PR: "Paraná",
  PE: "Pernambuco",
  PI: "Piauí",
  RJ: "Rio de Janeiro",
  RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul",
  RO: "Rondônia",
  RR: "Roraima",
  SC: "Santa Catarina",
  SP: "São Paulo",
  SE: "Sergipe",
  TO: "Tocantins",
};
const normalized = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function SearchSheet({
  visible,
  close,
  run,
  filters,
  bounds,
}: {
  visible: boolean;
  close: () => void;
  run: (f: Filters, b?: Viewport) => void;
  filters: Filters;
  bounds?: Viewport;
}) {
  if (!visible) return null;
  return (
    <SearchContent close={close} run={run} filters={filters} bounds={bounds} />
  );
}
function SearchContent({
  close,
  run,
  filters,
  bounds,
}: {
  close: () => void;
  run: (f: Filters, b?: Viewport) => void;
  filters: Filters;
  bounds?: Viewport;
}) {
  const [q, setQ] = useState("");
  const [state, setState] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  const history = useSearchHistory();
  const term = normalizeSearch(q);
  const cities = useQuery({
    queryKey: ["cities", state],
    enabled: !!state,
    queryFn: ({ signal }) =>
      apiClient.get<{
        data: { cities: { name: string; properties_count: number }[] };
      }>("/properties/locations/cities?state=" + state, {
        auth: false,
        signal,
      }),
    staleTime: 300000,
  });
  function submit(f: Filters, b?: Viewport) {
    history.save({ filters: f, bounds: b });
    run(f, b);
    close();
  }
  function keyword() {
    if (!term) return;
    if (
      term ===
      normalizeSearch(
        filters.q || [filters.city, filters.state].filter(Boolean).join(" - "),
      )
    ) {
      submit(filters, bounds);
      return;
    }
    submit({ ...filters, q: term, city: "", state: "", neighborhood: "" });
  }
  async function nearby() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!alive.current) return;
      if (!permission.granted) {
        setError("Localização desativada. Pesquise por cidade ou bairro.");
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      if (!alive.current) return;
      submit(
        { ...emptyFilters, purpose: filters.purpose },
        {
          latitude: coords.latitude,
          longitude: coords.longitude,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        },
      );
    } catch {
      if (alive.current)
        setError(
          "Não foi possível obter sua localização. Tente pesquisar pela cidade.",
        );
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  const matches = Object.entries(states)
    .filter(
      ([uf, name]) =>
        term &&
        (normalized(name).includes(normalized(term)) ||
          uf.toLowerCase() === normalized(term)),
    )
    .slice(0, 6);
  const places = (cities.data?.data.cities ?? [])
    .filter((c) => normalized(c.name).includes(normalized(term)))
    .slice(0, 12);
  function row(
    label: string,
    icon: ComponentIcon,
    action: () => void,
    detail?: string,
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={action}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderColor: colors.border,
        }}
      >
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            backgroundColor: colors.brandSoft,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name={icon} size={20} color={colors.brandDark} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontWeight: "600", fontSize: 15 }}>{label}</Text>
          {detail && (
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              {detail}
            </Text>
          )}
        </View>
        <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
      </Pressable>
    );
  }
  return (
    <Modal animationType="slide" transparent onRequestClose={close}>
      <View
        style={{
          flex: 1,
          backgroundColor: "#15233b66",
          justifyContent: "flex-end",
        }}
      >
        <Pressable
          accessibilityLabel="Fechar pesquisa"
          onPress={close}
          style={{ flex: 1 }}
        />
        <SafeAreaView
          edges={["bottom", "left", "right"]}
          style={{
            height: "90%",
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
            <View style={{ padding: 16, gap: 12 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text style={{ fontSize: 20, fontWeight: "700" }}>
                  Pesquisar
                </Text>
                <Pressable
                  onPress={close}
                  accessibilityLabel="Fechar"
                  style={{ padding: 10 }}
                >
                  <Ionicons name="close" size={22} color={colors.text} />
                </Pressable>
              </View>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  paddingHorizontal: 12,
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: 14,
                }}
              >
                <Ionicons
                  name="search-outline"
                  size={21}
                  color={colors.brandDark}
                />
                <TextInput
                  accessibilityLabel="Cidade, bairro ou palavra-chave"
                  autoFocus
                  value={q}
                  onChangeText={setQ}
                  onSubmitEditing={keyword}
                  returnKeyType="search"
                  maxLength={160}
                  placeholder="Cidade, bairro ou palavra-chave"
                  placeholderTextColor={colors.textMuted}
                  style={{
                    flex: 1,
                    minHeight: 48,
                    color: colors.text,
                    fontSize: 15,
                  }}
                />
                {!!q && (
                  <Pressable
                    accessibilityLabel="Limpar texto"
                    onPress={() => setQ("")}
                    style={{ padding: 8 }}
                  >
                    <Ionicons
                      name="close-circle"
                      size={20}
                      color={colors.textMuted}
                    />
                  </Pressable>
                )}
              </View>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingHorizontal: 16,
                paddingBottom: 24,
              }}
            >
              {!!term &&
                row("Buscar por “" + term + "”", "search-outline", keyword)}
              {!!term &&
                matches.map(([uf, name]) => (
                  <View key={uf}>
                    {row(
                      name + " · " + uf,
                      "location-outline",
                      () => {
                        setState(uf);
                        setQ("");
                      },
                      "Ver cidades",
                    )}
                  </View>
                ))}
              {!!state && (
                <>
                  {row(state + " · Todas as cidades", "map-outline", () =>
                    submit({
                      ...filters,
                      q: "",
                      city: "",
                      neighborhood: "",
                      state,
                    }),
                  )}
                  {cities.isLoading && <Text>Carregando cidades…</Text>}
                  {cities.isError &&
                    row(
                      "Tentar carregar cidades",
                      "refresh-outline",
                      () => void cities.refetch(),
                    )}
                  {!cities.isLoading && !cities.isError && !places.length && (
                    <Text>
                      Nenhuma cidade encontrada. Use a busca por texto.
                    </Text>
                  )}
                  {places.map((c) => (
                    <View key={c.name}>
                      {row(
                        c.name + " · " + state,
                        "location-outline",
                        () =>
                          submit({
                            ...filters,
                            q: "",
                            city: c.name,
                            state,
                            neighborhood: "",
                          }),
                        c.properties_count + " imóveis",
                      )}
                    </View>
                  ))}
                  {row("Selecionar outro estado", "map-outline", () => {
                    setState("");
                    setQ("");
                  })}
                </>
              )}
              {!state && !term && (
                <>
                  {row(
                    busy ? "Localizando…" : "Perto de mim",
                    "locate-outline",
                    () => void nearby(),
                    "Usar localização atual",
                  )}
                  {!!history.entries.length && (
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginTop: 18,
                      }}
                    >
                      <Text style={{ fontSize: 17, fontWeight: "700" }}>
                        Buscas recentes
                      </Text>
                      <Pressable onPress={history.clear} style={{ padding: 8 }}>
                        <Text style={{ color: colors.brandDark }}>Limpar</Text>
                      </Pressable>
                    </View>
                  )}
                  {history.entries.map((e, i) => (
                    <View key={i}>
                      {row(entryLabel(e), "time-outline", () => {
                        run(e.filters, e.bounds);
                        close();
                      })}
                    </View>
                  ))}
                  <Text
                    style={{ fontSize: 17, fontWeight: "700", marginTop: 18 }}
                  >
                    Localizações
                  </Text>
                  {Object.entries(states).map(([uf, name]) => (
                    <View key={uf}>
                      {row(
                        name + " · " + uf,
                        "location-outline",
                        () => setState(uf),
                        "Ver cidades",
                      )}
                    </View>
                  ))}
                </>
              )}
              {!!error && (
                <Text
                  accessibilityRole="alert"
                  style={{ color: colors.danger, paddingVertical: 8 }}
                >
                  {error}
                </Text>
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
type ComponentIcon = React.ComponentProps<typeof Ionicons>["name"];
