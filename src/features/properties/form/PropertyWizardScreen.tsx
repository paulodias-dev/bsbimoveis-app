import { useAuth } from '@/features/auth/AuthProvider';
import { owned, photoOrder, status, labels } from '../portfolio';
import { ApiRequestError } from '@/types/api';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FormProvider, useForm, type FieldPath, type UseFormSetError } from 'react-hook-form';
import { Text } from '@/components/ui/Kit';
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { ZodError } from 'zod';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { usePainelStore } from '@/stores/usePainelStore';
import { colors, radius, spacing } from '@/theme/tokens';
import type { Amenity, Property, PropertyCategory } from '@/types/api';
import {
  createProperty,
  getAmenities,
  getProperty,
  getPropertyCategories,
  removePropertyPhoto,
  reorderPropertyPhotos,
  requestPropertyPublication,
  updateProperty,
  uploadPropertyPhotos,
  type PreparedPropertyImage,
} from '../propertyService';
import {
  clearPropertyDraft,
  loadPropertyDraft,
  savePropertyDraft,
} from './propertyDraftStorage';
import {
  addressStepSchema,
  amenitiesStepSchema,
  buildAddressPayload,
  buildDetailsPayload,
  defaultPropertyFormValues,
  detailsStepSchema,
  propertyFormSchema,
  propertyToFormValues,
  type PropertyFormValues,
} from './schema';
import { AddressStep } from './steps/AddressStep';
import { AmenitiesStep } from './steps/AmenitiesStep';
import { DetailsStep } from './steps/DetailsStep';
import { PhotosStep } from './steps/PhotosStep';
import { ReviewStep } from './steps/ReviewStep';

interface PropertyWizardScreenProps {
  propertyId?: number;
}

interface FeedbackState {
  message: string;
  tone: 'success' | 'error';
}

const steps = [
  { id: 'details', label: 'Dados' },
  { id: 'address', label: 'Endereço' },
  { id: 'amenities', label: 'Comodidades' },
  { id: 'photos', label: 'Fotos' },
  { id: 'review', label: 'Publicar' },
] as const;

function applyValidationErrors(
  error: ZodError,
  setError: UseFormSetError<PropertyFormValues>,
): void {
  error.issues.forEach((issue) => {
    const field = issue.path[0];
    if (typeof field === 'string') {
      setError(field as FieldPath<PropertyFormValues>, {
        type: 'validate',
        message: issue.message,
      });
    }
  });
}

function coordinatesMatch(
  expected: number,
  actual: number | string | null | undefined,
): boolean {
  const parsed = actual === null || actual === undefined || actual === ''
    ? null
    : Number(actual);

  return (
    parsed !== null &&
    Number.isFinite(parsed) &&
    Math.abs(expected - parsed) <= 0.00000005
  );
}

function firstInvalidStep(error: ZodError): number {
  const field = error.issues[0]?.path[0];
  if (
    field === 'postal_code' ||
    field === 'address_line' ||
    field === 'address_number' ||
    field === 'address_complement' ||
    field === 'neighborhood' ||
    field === 'city' ||
    field === 'state' ||
    field === 'latitude' ||
    field === 'longitude'
  ) {
    return 1;
  }
  if (field === 'amenity_ids') return 2;
  return 0;
}

export function PropertyWizardScreen({ propertyId }: PropertyWizardScreenProps) {
  const { user } = useAuth();
  if (!user) return null;
  return <Wizard key={user.id + '-' + propertyId} owner={user.id} propertyId={propertyId} />;
}
function Wizard({ owner, propertyId }: PropertyWizardScreenProps & { owner: number }) {
  const [fatal, setFatal] = useState('');
  const [retry, setRetry] = useState(0);
  const [resume, setResume] = useState<Awaited<ReturnType<typeof loadPropertyDraft>>>(null);
  const queryClient = useQueryClient();
  const form = useForm<PropertyFormValues>({
    defaultValues: defaultPropertyFormValues,
    mode: 'onBlur',
  });
  const {
    clearErrors,
    getValues,
    reset,
    setError,
    formState: { isDirty },
  } = form;

  const [property, setProperty] = useState<Property | null>(null);
  const [categories, setCategories] = useState<PropertyCategory[]>([]);
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(propertyId ? 4 : 0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [busyPhotoId, setBusyPhotoId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const showFeedback = useCallback(
    (message: string | null, tone: 'success' | 'error' = 'success') => {
      setFeedback(message ? { message, tone } : null);
    },
    [],
  );

  const isEditMode = propertyId !== undefined;
  const publicationLocked = Boolean(
    property?.is_published ||
    property?.publication_status === 'approved' ||
    property?.publication_status === 'pending_review',
  );

  useEffect(() => {
    let active = true;

    async function load() {
      setIsLoading(true);
      showFeedback(null);

      setFatal('');
      try {
        if (propertyId !== undefined && (!Number.isSafeInteger(propertyId) || propertyId <= 0))
          throw new Error('Código de imóvel inválido.');
        const [cats, features, record, draft] = await Promise.all([
          getPropertyCategories(),
          getAmenities(),
          propertyId ? getProperty(propertyId) : null,
          loadPropertyDraft(owner).catch(() => null),
        ]);
        if (!active) return;
        if (!cats.data.length) throw new Error('Nenhuma categoria disponível para o cadastro.');
        setCategories(cats.data);
        setAmenities(features.data);
        if (record && propertyId) {
          if (!owned(record.data, propertyId, owner))
            throw new Error('Este imóvel não pertence à sua carteira.');
          setProperty(record.data);
          reset(propertyToFormValues(record.data));
          if (draft?.propertyId === propertyId && record.data.publication_status === 'draft')
            setCurrentStep(draft.currentStep);
        } else setResume(draft);
      } catch (e) {
        if (active) setFatal(e instanceof Error ? e.message : 'Falha ao abrir o cadastro.');
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [owner, propertyId, reset, showFeedback, retry]);

  function sync(next: Property) {
    if (!owned(next, property?.id ?? propertyId ?? next.id, owner))
      throw new Error('Resposta incompatível com a carteira atual.');
    if (next === property) return;
    setProperty(next);
    reset(propertyToFormValues(next));
    void usePainelStore.getState().hydrate(true);
    if (property?.is_published || next.is_published) {
      void queryClient.invalidateQueries({ queryKey: ['discovery'] });
      void queryClient.invalidateQueries({ queryKey: ['featured'] });
    }
  }

  async function persistLocalDraft(
    nextStep: number,
    nextProperty: Property,
    nextMaxUnlockedStep: number,
  ) {
    if (nextProperty.publication_status !== 'draft') return;
    try {
      await savePropertyDraft(owner, {
        propertyId: nextProperty.id,
        currentStep: nextStep,
        maxUnlockedStep: nextMaxUnlockedStep,
      });
    } catch {
      Alert.alert(
        'Anúncio salvo no portal',
        'Não foi possível guardar a etapa neste aparelho. Retome em Meus anúncios.',
      );
    }
  }

  function fail(error: unknown) {
    const messages: string[] = [];
    if (error instanceof ApiRequestError && error.details) {
      for (const [key, errors] of Object.entries(error.details)) {
        const field = key.split('.')[0];
        const message = Array.isArray(errors) ? errors[0] : errors;
        if (typeof message !== 'string') continue;
        messages.push(message);
        if (field && Object.hasOwn(defaultPropertyFormValues, field))
          setError(field as FieldPath<PropertyFormValues>, { message });
      }
    }
    showFeedback(
      messages.join(' ') ||
        (error instanceof Error ? error.message : 'Não foi possível concluir.'),
      'error',
    );
  }

  function changed(step: number) {
    if (!property) return false;
    const original = propertyToFormValues(property),
      values = getValues();
    if (step === 0)
      return (
        JSON.stringify(buildDetailsPayload(values)) !==
        JSON.stringify(buildDetailsPayload(original))
      );
    if (step === 1)
      return (
        JSON.stringify(buildAddressPayload(values)) !==
          JSON.stringify(buildAddressPayload(original)) ||
        Boolean(values.latitude) !== Boolean(original.latitude) ||
        Boolean(values.longitude) !== Boolean(original.longitude)
      );
    if (step === 2)
      return [...values.amenity_ids].sort().join() !== [...original.amenity_ids].sort().join();
    return false;
  }
  function navigate(step: number) {
    if (changed(currentStep)) {
      Alert.alert(
        'Alterações pendentes',
        'Salve a etapa para continuar ou descarte as alterações desta seção.',
        [
          { text: 'Continuar editando', style: 'cancel' },
          {
            text: 'Descartar',
            style: 'destructive',
            onPress: () => {
              if (property) reset(propertyToFormValues(property));
              setCurrentStep(step);
              showFeedback(null);
            },
          },
        ],
      );
      return;
    }
    setCurrentStep(step);
    showFeedback(null);
  }
  async function saveSection(id: number, step: number, payload: Record<string, unknown>) {
    if (property && !changed(step)) return { data: property, message: 'Etapa conferida.' };
    return updateProperty(id, payload);
  }
  async function saveDetails() {
    clearErrors();
    const values = getValues();
    if (
      property &&
      ((property.area_useful != null && !values.area_useful.trim()) ||
        (property.area_total != null && !values.area_total.trim()))
    ) {
      showFeedback('Mantenha as áreas já cadastradas ou informe novos valores.', 'error');
      return;
    }
    const parsed = detailsStepSchema.safeParse(values);
    if (!parsed.success) {
      applyValidationErrors(parsed.error, setError);
      showFeedback('Revise os campos destacados antes de continuar.', 'error');
      return;
    }

    setIsSaving(true);
    showFeedback(null);
    try {
      const id = property?.id ?? propertyId;
      const response = id
        ? await saveSection(id, 0, buildDetailsPayload(values))
        : await createProperty(buildDetailsPayload(values));
      const nextMax = Math.max(maxUnlockedStep, 1);
      sync(response.data);
      setMaxUnlockedStep(nextMax);
      setCurrentStep(1);
      await persistLocalDraft(1, response.data, nextMax);
      showFeedback(response.message ?? 'Dados do imóvel salvos como rascunho.', 'success');
    } catch (error) {
      fail(error);
    } finally {
      setIsSaving(false);
    }
  }

  async function saveAddress() {
    if (!property?.id) {
      setCurrentStep(0);
      showFeedback('Salve os dados do imóvel antes de informar o endereço.', 'error');
      return;
    }

    clearErrors();
    const values = getValues();
    const parsed = addressStepSchema.safeParse(values);
    if (!parsed.success) {
      applyValidationErrors(parsed.error, setError);
      showFeedback('Revise o endereço e a posição do pino.', 'error');
      return;
    }

    setIsSaving(true);
    showFeedback(null);
    try {
      const payload = buildAddressPayload(values);
      const response = await saveSection(property.id, 1, payload);
      if (
        !coordinatesMatch(payload.latitude, response.data.latitude) ||
        !coordinatesMatch(payload.longitude, response.data.longitude)
      ) {
        throw new Error(
          'A API não confirmou as coordenadas. O formulário permaneceu nesta etapa para preservar a posição do pino.',
        );
      }

      const nextMax = Math.max(maxUnlockedStep, 2);
      sync(response.data);
      setMaxUnlockedStep(nextMax);
      setCurrentStep(2);
      await persistLocalDraft(2, response.data, nextMax);
      showFeedback(response.message ?? 'Endereço e mapa salvos.', 'success');
    } catch (error) {
      fail(error);
    } finally {
      setIsSaving(false);
    }
  }

  async function saveAmenities() {
    if (!property?.id) {
      setCurrentStep(0);
      showFeedback('Salve os dados do imóvel antes de escolher comodidades.', 'error');
      return;
    }

    clearErrors();
    const values = getValues();
    const parsed = amenitiesStepSchema.safeParse(values);
    if (!parsed.success) {
      applyValidationErrors(parsed.error, setError);
      return;
    }

    setIsSaving(true);
    showFeedback(null);
    try {
      const response = await saveSection(property.id, 2, {
        amenity_ids: parsed.data.amenity_ids,
      });
      const nextMax = Math.max(maxUnlockedStep, 3);
      sync(response.data);
      setMaxUnlockedStep(nextMax);
      setCurrentStep(3);
      await persistLocalDraft(3, response.data, nextMax);
      showFeedback(response.message ?? 'Comodidades salvas.', 'success');
    } catch (error) {
      fail(error);
    } finally {
      setIsSaving(false);
    }
  }

  async function continueFromPhotos() {
    if (!property) return;
    const nextMax = Math.max(maxUnlockedStep, 4);
    setMaxUnlockedStep(nextMax);
    setCurrentStep(4);
    await persistLocalDraft(4, property, nextMax);
    showFeedback('Revise o anúncio antes de solicitar a publicação.', 'success');
  }

  async function uploadPhotos(images: PreparedPropertyImage[]) {
    if (!property?.id || images.length === 0) return;
    const limit = property.photo_limit;
    const currentCount = property.photos?.length ?? 0;
    if (limit !== null && currentCount + images.length > limit) {
      showFeedback(`Seu plano permite no máximo ${limit} fotos por imóvel.`, 'error');
      return;
    }

    setIsUploading(true);
    showFeedback(null);
    try {
      const response = await uploadPropertyPhotos(property.id, images, (nextProperty) => {
        sync(nextProperty);
      });
      sync(response.data);
      showFeedback(response.message ?? 'Fotos enviadas com sucesso.', 'success');
    } catch (error) {
      fail(error);
    } finally {
      setIsUploading(false);
    }
  }

  async function removePhoto(photoId: number) {
    if (!property?.id) return;
    setBusyPhotoId(photoId);
    showFeedback(null);
    try {
      const response = await removePropertyPhoto(property.id, photoId);
      sync(response.data);
      showFeedback(response.message ?? 'Foto removida.', 'success');
    } catch (error) {
      fail(error);
    } finally {
      setBusyPhotoId(null);
    }
  }

  async function movePhoto(photoId: number, direction: -1 | 1 | 'cover') {
    if (!property?.id) return;
    const reordered = photoOrder(property.photos, photoId, direction);
    if (!reordered) return;
    setBusyPhotoId(photoId);
    showFeedback(null);
    try {
      const response = await reorderPropertyPhotos(property.id, reordered);
      sync(response.data);
      showFeedback(response.message ?? 'Ordem das fotos atualizada.', 'success');
    } catch (error) {
      fail(error);
    } finally {
      setBusyPhotoId(null);
    }
  }

  async function publish() {
    if (!property?.id) {
      setCurrentStep(0);
      showFeedback('Salve o rascunho antes de solicitar a publicação.', 'error');
      return;
    }
    if (publicationLocked) {
      showFeedback('Este anúncio já está publicado ou aguardando revisão.', 'error');
      return;
    }

    clearErrors();
    const parsed = propertyFormSchema.safeParse(getValues());
    if (!parsed.success) {
      applyValidationErrors(parsed.error, setError);
      setCurrentStep(firstInvalidStep(parsed.error));
      showFeedback('Existem dados obrigatórios pendentes antes da publicação.', 'error');
      return;
    }

    if (!property.photos?.length) {
      setCurrentStep(3);
      showFeedback('Adicione ao menos uma foto para publicar.', 'error');
      return;
    }
    if (property.can_request_publication === false) {
      showFeedback('A publicação não está disponível para este anúncio.', 'error');
      return;
    }
    const unsaved = [0, 1, 2].find(changed);
    if (unsaved !== undefined) {
      setCurrentStep(unsaved);
      showFeedback('Salve as alterações antes de publicar.', 'error');
      return;
    }
    setIsPublishing(true);
    showFeedback(null);
    try {
      const response = await requestPropertyPublication(property.id);
      sync(response.data);
      setMaxUnlockedStep(4);
      await clearPropertyDraft(owner, property.id).catch(() => undefined);
      await queryClient.invalidateQueries({ queryKey: ['subscription'] });
      showFeedback(
        response.message ?? 'Publicação solicitada. O imóvel foi enviado para revisão.',
        'success',
      );
    } catch (error) {
      fail(error);
    } finally {
      setIsPublishing(false);
    }
  }

  const submitting = useRef(false);
  async function handlePrimaryAction() {
    if (submitting.current || busy) return;
    submitting.current = true;
    try {
      await runStep();
    } finally {
      submitting.current = false;
    }
  }
  async function runStep() {
    if (currentStep === 0) return saveDetails();
    if (currentStep === 1) return saveAddress();
    if (currentStep === 2) return saveAmenities();
    if (currentStep === 3) return continueFromPhotos();
    return publish();
  }

  const primaryLabel = useMemo(() => {
    if (currentStep === 0) return 'Salvar dados e continuar';
    if (currentStep === 1) return 'Salvar endereço e continuar';
    if (currentStep === 2) return 'Salvar comodidades e continuar';
    if (currentStep === 3) return 'Revisar anúncio';
    if (publicationLocked && property) return labels[status(property)];
    return 'Solicitar publicação';
  }, [currentStep, publicationLocked, property]);

  function handlePrimaryPress() {
    if (property?.publication_status === 'approved' && changed(currentStep))
      Alert.alert(
        'Enviar para nova revisão?',
        'Ao salvar as alterações, o anúncio sairá da vitrine até nova aprovação.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Salvar', onPress: () => void handlePrimaryAction() },
        ],
      );
    else void handlePrimaryAction();
  }

  function handleExitToListings() {
    const exit = () => router.dismissTo('/anuncios');
    if (changed(currentStep) || (!property && isDirty))
      Alert.alert('Sair sem salvar?', 'Os dados ainda não salvos serão descartados.', [
        { text: 'Continuar editando', style: 'cancel' },
        { text: 'Sair', style: 'destructive', onPress: exit },
      ]);
    else exit();
  }

  const busy = preparing || isSaving || isUploading || isPublishing || busyPhotoId !== null;
  const primaryButton = (
    <Button
      label={currentStep < 3 ? 'Salvar e continuar' : primaryLabel}
      loading={isSaving || isPublishing}
      disabled={busy || (currentStep === 4 && publicationLocked)}
      onPress={handlePrimaryPress}
      style={keyboardVisible ? styles.keyboardPrimaryButton : [styles.footerButton, { flex: 2 }]}
    />
  );

  if (fatal)
    return (
      <Screen>
        <StateView
          title="Não foi possível abrir o anúncio"
          description={fatal}
          actionLabel="Tentar novamente"
          onAction={() => setRetry((n) => n + 1)}
        />
        <Button label="Meus anúncios" onPress={() => router.dismissTo('/anuncios')} />
      </Screen>
    );
  if (isLoading) {
    return (
      <Screen>
        <StateView title="Carregando cadastro do imóvel..." loading />
      </Screen>
    );
  }

  if (resume)
    return (
      <Screen>
        <PageHeader
          title="Continuar cadastro?"
          description={
            'Você salvou o anúncio #' +
            resume.propertyId +
            '. Um novo cadastro mantém o anterior na carteira.'
          }
        />
        <Button
          label="Retomar anúncio"
          onPress={() =>
            router.replace({
              pathname: '/painel/imoveis/[id]/editar',
              params: { id: resume.propertyId },
            })
          }
        />
        <Button
          label="Criar outro imóvel"
          variant="secondary"
          onPress={() => {
            void clearPropertyDraft(owner, resume.propertyId).catch(() => undefined);
            setResume(null);
          }}
        />
      </Screen>
    );
  return (
    <FormProvider {...form}>
      <Screen
        key={currentStep}
        footer={
          !keyboardVisible ? (
            <View style={styles.footerActions}>
              {currentStep > 0 ? (
                <Button
                  label="Voltar"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => {
                    navigate(currentStep - 1);
                  }}
                  style={styles.footerButton}
                />
              ) : null}
              {primaryButton}
            </View>
          ) : null
        }
      >
        <PageHeader
          eyebrow={isEditMode ? 'Editar anúncio' : 'Cadastro de imóvel'}
          title={isEditMode ? property?.title || 'Editar imóvel' : 'Novo anúncio'}
          description={
            property
              ? labels[status(property)] +
                (property.publication_status === 'approved'
                  ? ' · Alterar os dados envia o anúncio para nova revisão.'
                  : '')
              : 'Salve cada etapa para retomar depois em Meus anúncios.'
          }
        />

        <View style={{ gap: 8 }}>
          <Text style={{ color: colors.brand, fontWeight: '700' }}>
            Etapa {currentStep + 1} de {steps.length} · {steps[currentStep]?.label}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {steps.map((step, index) => (
              <Pressable
                key={step.id}
                accessibilityRole="button"
                accessibilityLabel={step.label}
                accessibilityState={{
                  selected: index === currentStep,
                  disabled: busy || index > maxUnlockedStep,
                }}
                disabled={busy || index > maxUnlockedStep}
                onPress={() => navigate(index)}
                style={{ flex: 1, minHeight: 44, justifyContent: 'center', gap: 5 }}
              >
                <View
                  style={{
                    height: 6,
                    borderRadius: 4,
                    backgroundColor:
                      index <= currentStep
                        ? colors.brand
                        : index <= maxUnlockedStep
                          ? '#99cdb6'
                          : colors.border,
                  }}
                />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    fontWeight: '600',
                    fontSize: 11,
                    textAlign: 'center',
                    color: index === currentStep ? colors.brand : colors.textMuted,
                  }}
                >
                  {index === 2 ? 'Itens' : step.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        {feedback ? (
          <Card
            style={feedback.tone === 'error' ? styles.feedbackError : styles.feedbackSuccess}
          >
            <Text
              style={
                feedback.tone === 'error'
                  ? styles.feedbackErrorText
                  : styles.feedbackSuccessText
              }
            >
              {feedback.message}
            </Text>
          </Card>
        ) : null}

        <View pointerEvents={busy ? 'none' : 'auto'}>
          {currentStep === 0 ? <DetailsStep categories={categories} /> : null}
          {currentStep === 1 ? <AddressStep onFeedback={showFeedback} /> : null}
          {currentStep === 2 ? <AmenitiesStep amenities={amenities} /> : null}
          {currentStep === 3 && property ? (
            <PhotosStep
              property={property}
              isUploading={isUploading}
              busyPhotoId={busyPhotoId}
              onPreparing={setPreparing}
              onUpload={uploadPhotos}
              onRemove={removePhoto}
              onMove={movePhoto}
              onFeedback={showFeedback}
            />
          ) : null}
          {currentStep === 4 && property ? (
            <ReviewStep values={getValues()} property={property} categories={categories} />
          ) : null}
        </View>
        {keyboardVisible ? (
          <View style={styles.keyboardActions}>
            {primaryButton}
            <Button
              disabled={busy}
              label="Voltar para meus anúncios"
              variant="secondary"
              onPress={handleExitToListings}
            />
          </View>
        ) : (
          <Button
            disabled={busy}
            label="Voltar para meus anúncios"
            variant="secondary"
            onPress={handleExitToListings}
          />
        )}
      </Screen>
    </FormProvider>
  );
}

const styles = StyleSheet.create({
  feedbackSuccess: { borderColor: '#6CE9A6', backgroundColor: '#ECFDF3' },
  feedbackSuccessText: { color: '#027A48', fontSize: 13, fontWeight: '700' },
  feedbackError: { borderColor: '#FDA29B', backgroundColor: '#FEF3F2' },
  feedbackErrorText: { color: colors.danger, fontSize: 13, fontWeight: '700' },
  footerActions: { flexDirection: 'row', gap: spacing.sm },
  footerButton: { flex: 1, paddingHorizontal: spacing.sm },
  keyboardActions: { gap: spacing.sm },
  keyboardPrimaryButton: { paddingHorizontal: spacing.sm },
});
