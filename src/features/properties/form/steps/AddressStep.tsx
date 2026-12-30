import { propertyMapAvailable } from '@/components/maps/availability';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { Text } from '@/components/ui/Kit';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, type Region } from '@/components/maps/NativeMap';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors, radius, spacing } from '@/theme/tokens';
import {
  geocodeAddress,
  lookupPostalCode,
  type AddressSearchInput,
} from '../../addressService';
import { FormTextField } from '../FormTextField';
import type { PropertyFormValues } from '../schema';
import { formatPostalCodeBR } from '@/utils/brMasks';

interface AddressStepProps {
  onFeedback: (message: string | null, tone?: 'success' | 'error') => void;
}

const fallbackRegion: Region = {
  latitude: -15.793889,
  longitude: -47.882778,
  latitudeDelta: 0.06,
  longitudeDelta: 0.06,
};

const COORDINATE_PRECISION = 7;

interface GeocodeOptions {
  notify?: boolean;
}

export function AddressStep({ onFeedback }: AddressStepProps) {
  const mapAvailable = propertyMapAvailable();
  const { control, getValues, setValue, clearErrors } = useFormContext<PropertyFormValues>();
  const postalCode = useWatch({ control, name: 'postal_code' });
  const latitude = useWatch({ control, name: 'latitude' });
  const longitude = useWatch({ control, name: 'longitude' });
  const [isLookingUpCep, setIsLookingUpCep] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const lastLookupCepRef = useRef(postalCode.replace(/\D/g, ''));
  const activePostalLookupCepRef = useRef('');
  const postalLookupRequestRef = useRef(0);
  const geocodingRequestRef = useRef(0);

  const coordinate = useMemo(() => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!latitude || !longitude || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return { latitude: fallbackRegion.latitude, longitude: fallbackRegion.longitude };
    }
    return { latitude: lat, longitude: lng };
  }, [latitude, longitude]);

  const [mapRegion, setMapRegion] = useState<Region>({
    ...fallbackRegion,
    ...coordinate,
  });

  useEffect(() => {
    setMapRegion((current) => ({ ...current, ...coordinate }));
  }, [coordinate]);

  async function locateAddress(
    overrides: Partial<AddressSearchInput> = {},
    options: GeocodeOptions = {},
  ): Promise<boolean> {
    const values = getValues();
    const requestId = ++geocodingRequestRef.current;
    const input: AddressSearchInput = {
      postal_code: overrides.postal_code ?? values.postal_code,
      address_line: overrides.address_line ?? values.address_line,
      address_number: overrides.address_number ?? values.address_number,
      neighborhood: overrides.neighborhood ?? values.neighborhood,
      city: overrides.city ?? values.city,
      state: overrides.state ?? values.state,
    };
    const notify = options.notify !== false;

    setIsGeocoding(true);
    if (notify) onFeedback(null);

    try {
      const geocoded = await geocodeAddress(input);
      if (requestId !== geocodingRequestRef.current) return false;

      const latitude = Number(geocoded.latitude);
      const longitude = Number(geocoded.longitude);
      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
      ) {
        throw new Error('O serviço retornou uma localização inválida.');
      }

      setValue('latitude', latitude.toFixed(COORDINATE_PRECISION), {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
      setValue('longitude', longitude.toFixed(COORDINATE_PRECISION), {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
      clearErrors(['latitude', 'longitude']);
      setMapRegion({
        latitude,
        longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      });
      if (notify) {
        onFeedback(
          mapAvailable
            ? 'Endereço localizado. Arraste o pino para ajustar a posição.'
            : 'Endereço localizado. Confira as coordenadas.',
          'success',
        );
      }
      return true;
    } catch (error) {
      if (requestId === geocodingRequestRef.current && notify) {
        onFeedback(
          error instanceof Error ? error.message : 'Não foi possível localizar o endereço.',
          'error',
        );
      }
      return false;
    } finally {
      if (requestId === geocodingRequestRef.current) setIsGeocoding(false);
    }
  }

  async function locateCurrentAddress() {
    await locateAddress();
  }

  function updateMapCoordinate(next: { latitude: number; longitude: number }) {
    if (
      !Number.isFinite(next.latitude) ||
      !Number.isFinite(next.longitude) ||
      next.latitude < -90 ||
      next.latitude > 90 ||
      next.longitude < -180 ||
      next.longitude > 180
    ) {
      return;
    }

    setValue('latitude', next.latitude.toFixed(COORDINATE_PRECISION), {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
    setValue('longitude', next.longitude.toFixed(COORDINATE_PRECISION), {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
    clearErrors(['latitude', 'longitude']);
    setMapRegion((current) => ({
      ...current,
      latitude: next.latitude,
      longitude: next.longitude,
    }));
  }

  useEffect(() => {
    const digits = postalCode.replace(/\D/g, '');
    if (
      digits === lastLookupCepRef.current ||
      digits === activePostalLookupCepRef.current
    ) {
      return;
    }

    const requestId = ++postalLookupRequestRef.current;
    activePostalLookupCepRef.current = digits;
    lastLookupCepRef.current = '';
    geocodingRequestRef.current += 1;
    setValue('latitude', '');
    setValue('longitude', '');
    clearErrors(['latitude', 'longitude']);
    if (digits.length !== 8) {
      activePostalLookupCepRef.current = '';
      setIsLookingUpCep(false);
      return;
    }

    let active = true;
    const timer = setTimeout(() => {
      void (async () => {
        setIsLookingUpCep(true);
        onFeedback(null);
        try {
          const address = await lookupPostalCode(digits);
          if (!active || requestId !== postalLookupRequestRef.current) return;

          const resolvedPostalCode = formatPostalCodeBR(address.postalCode || digits);
          const resolvedStreet = address.street || getValues('address_line');
          const resolvedNeighborhood = address.neighborhood || getValues('neighborhood');
          const resolvedCity = address.city || getValues('city');
          const resolvedState = (address.state || getValues('state')).toUpperCase();

          setValue('postal_code', resolvedPostalCode, { shouldDirty: true });
          if (address.street) setValue('address_line', address.street, { shouldDirty: true });
          if (address.neighborhood) {
            setValue('neighborhood', address.neighborhood, { shouldDirty: true });
          }
          if (address.city) setValue('city', address.city, { shouldDirty: true });
          if (address.state) setValue('state', resolvedState, { shouldDirty: true });

          const geocodeRequestId = geocodingRequestRef.current + 1;
          const located = await locateAddress(
            {
              postal_code: resolvedPostalCode,
              address_line: resolvedStreet,
              address_number: getValues('address_number'),
              neighborhood: resolvedNeighborhood,
              city: resolvedCity,
              state: resolvedState,
            },
            { notify: false },
          );
          if (!active || requestId !== postalLookupRequestRef.current) return;
          if (geocodingRequestRef.current !== geocodeRequestId) return;

          lastLookupCepRef.current = digits;
          onFeedback(
            located
              ? mapAvailable
                ? 'CEP encontrado. Endereço e localização carregados no mapa; arraste o pino se necessário.'
                : 'CEP encontrado. Endereço e coordenadas carregados.'
              : 'CEP encontrado. Toque em “Localizar endereço no mapa” se precisar ajustar a localização.',
            located ? 'success' : 'error',
          );
        } catch (error) {
          if (!active || requestId !== postalLookupRequestRef.current) return;
          onFeedback(
            error instanceof Error ? error.message : 'Não foi possível consultar o CEP.',
            'error',
          );
        } finally {
          if (active && requestId === postalLookupRequestRef.current) {
            activePostalLookupCepRef.current = '';
            setIsLookingUpCep(false);
          }
        }
      })();
    }, 450);

    return () => {
      active = false;
      clearTimeout(timer);
      if (requestId === postalLookupRequestRef.current) {
        activePostalLookupCepRef.current = '';
        setIsLookingUpCep(false);
      }
    };
  }, [clearErrors, getValues, mapAvailable, onFeedback, postalCode, setValue]);

  return (
    <View style={styles.container}>
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Endereço</Text>
        <FormTextField
          name="postal_code"
          label="CEP"
          placeholder="00000-000"
          keyboardType="numeric"
          postalCode
          hint={
            isLookingUpCep
              ? 'Consultando CEP...'
              : 'O endereço será preenchido automaticamente.'
          }
        />
        <FormTextField
          name="address_line"
          label="Logradouro"
          placeholder="Rua, avenida ou quadra"
          autoCapitalize="words"
        />
        <FormTextField
          name="address_number"
          label="Número"
          placeholder="Ex.: 120 ou S/N"
          autoCapitalize="characters"
        />
        <FormTextField
          name="address_complement"
          label="Complemento"
          placeholder="Bloco, apartamento ou referência"
        />
        <FormTextField
          name="neighborhood"
          label="Bairro"
          placeholder="Ex.: Asa Norte"
          autoCapitalize="words"
        />
        <View style={styles.twoColumns}>
          <View style={styles.cityColumn}>
            <FormTextField
              name="city"
              label="Cidade"
              placeholder="Brasília"
              autoCapitalize="words"
            />
          </View>
          <View style={styles.stateColumn}>
            <FormTextField
              name="state"
              label="UF"
              placeholder="DF"
              autoCapitalize="characters"
            />
          </View>
        </View>
        <Button
          label={isGeocoding ? 'Localizando...' : 'Localizar endereço no mapa'}
          variant="secondary"
          loading={isGeocoding}
          onPress={() => void locateCurrentAddress()}
        />
      </Card>

      <Card style={styles.section}>
        <View style={styles.mapHeader}>
          <View style={styles.mapHeaderText}>
            <Text style={styles.sectionTitle}>Posição do imóvel</Text>
            <Text style={styles.sectionHint}>
              {mapAvailable
                ? 'Toque no mapa ou pressione e arraste o pino para corrigir a localização.'
                : 'Mapa indisponível. Localize o endereço ou informe as coordenadas.'}
            </Text>
          </View>
        </View>
        {mapAvailable ? (
          <View style={styles.mapShell}>
            <MapView
              style={StyleSheet.absoluteFill}
              region={mapRegion}
              onRegionChangeComplete={setMapRegion}
              onPress={(event) => {
                if (event.nativeEvent.action === 'marker-press') return;
                updateMapCoordinate(event.nativeEvent.coordinate);
                onFeedback('Localização ajustada. Salve para confirmar a posição.', 'success');
              }}
            >
              <Marker
                coordinate={coordinate}
                draggable
                anchor={{ x: 0.5, y: 1 }}
                accessibilityLabel="Marcador da localização do imóvel. Pressione e arraste para ajustar."
                onDragStart={() => {
                  onFeedback('Arraste o marcador e solte na posição desejada.', 'success');
                }}
                onDragEnd={(event) => {
                  updateMapCoordinate(event.nativeEvent.coordinate);
                  onFeedback('Localização ajustada. Salve para confirmar a posição.', 'success');
                }}
              >
                <View collapsable={false} style={styles.markerTouchArea}>
                  <View style={styles.markerSurface}>
                    <Ionicons name="location-sharp" size={34} color={colors.brand} />
                  </View>
                  <View style={styles.markerTip} />
                </View>
              </Marker>
            </MapView>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            <FormTextField name="latitude" label="Latitude" placeholder="-15.793889" />
            <FormTextField name="longitude" label="Longitude" placeholder="-47.882778" />
          </View>
        )}
        <Text style={styles.coordinates}>
          {latitude && longitude
            ? 'Coordenadas: ' +
              Number(latitude).toFixed(COORDINATE_PRECISION) +
              ', ' +
              Number(longitude).toFixed(COORDINATE_PRECISION)
            : mapAvailable
              ? 'Localize o endereço, toque no mapa ou arraste o pino para confirmar a posição.'
              : 'Localize o endereço ou informe as coordenadas.'}
        </Text>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  section: { gap: spacing.md },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '900' },
  sectionHint: { color: colors.textMuted, fontSize: 12, marginTop: spacing.xs },
  twoColumns: { flexDirection: 'row', gap: spacing.sm },
  cityColumn: { flex: 1 },
  stateColumn: { width: 86 },
  mapHeader: { flexDirection: 'row', alignItems: 'center' },
  mapHeaderText: { flex: 1 },
  mapShell: {
    height: 280,
    overflow: 'hidden',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  markerTouchArea: {
    width: 64,
    height: 76,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  markerSurface: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.brand,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  markerTip: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 12,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.brand,
  },
  coordinates: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
});
