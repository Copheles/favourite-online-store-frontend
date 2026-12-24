import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  KeyRound,
  LayoutGrid,
  LayoutPanelLeft,
  Palette,
  Printer,
  Receipt,
  SlidersHorizontal,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { ApiErrorAlert } from "@/components/forms/ApiErrorAlert";
import { FormTextField } from "@/components/forms/FormTextField";
import { FormTextareaField } from "@/components/forms/FormTextareaField";
import { FormSelect } from "@/components/forms/FormSelect";
import { useAppearance } from "@/components/layout/AppearanceProvider";
import { PageHeader } from "@/components/shared/PageStates";
import { PosPageShell } from "@/components/shared/pos/PosPageShell";
import { ProductExcelPanel } from "@/components/forms/ProductExcelPanel";
import type { AppLayoutMode } from "@/lib/appearanceStorage";
import { cn } from "@/lib/utils";
import { getStoreSettings, updateStoreSettings } from "@/apis/settings.api";
import { updateCurrentBranchShopInfo } from "@/apis/branch.api";
import { useAuth } from "@/hooks/useAuth";
import { useBranch } from "@/hooks/useBranch";
import { useBranchSwitchDirtyGuard } from "@/hooks/useBranchSwitchDirtyGuard";
import { useAdminMutations } from "@/hooks/useAdmin";
import { ReceiptTicket } from "@/components/receipt/ReceiptTicket";
import { RECEIPT_PREVIEW_SAMPLE } from "@/components/receipt/receiptPreviewSample";
import { useReceiptPrintSettings } from "@/hooks/useReceiptPrintSettings";
import {
  FALLBACK_PAPER_WIDTH_MM,
  resolvePaperWidthMm,
} from "@/lib/printSettingsStorage";
import {
  formValuesToSetting,
  settingToFormValues,
} from "@/lib/receiptPaperSettingsForm";
import { queryKeys } from "@/lib/queryKeys";
import { useAppDispatch } from "@/redux/hooks";
import { updateBranchDetails } from "@/redux/slices/branchSlice";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getBranchShopSettingsSchema,
  getPasswordSchema,
  getPointsSettingsSchema,
  getReceiptPaperSchema,
  getShopSettingsSchema,
  RECEIPT_PRINT_SCALE_PRESETS,
  RECEIPT_PAPER_WIDTH_PRESETS,
  type PasswordFormValues,
  type PointsSettingsFormValues,
  type ReceiptPaperFormValues,
  type BranchShopSettingsFormValues,
  type ShopSettingsFormValues,
} from "@/validation/settings.validation";

type SettingsSectionId =
  | "general"
  | "appearance"
  | "localDevice"
  | "branchReceiptInfo"
  | "shopInfo"
  | "featureControl"
  | "excelImport";

const SECTION_META: Array<{
  id: SettingsSectionId;
  icon: React.ComponentType<{ className?: string }>;
  operatorOnly?: boolean;
  superAdminOnly?: boolean;
}> = [
  { id: "general", icon: KeyRound },
  { id: "appearance", icon: Palette },
  { id: "localDevice", icon: Printer, operatorOnly: true },
  { id: "branchReceiptInfo", icon: Receipt, operatorOnly: true },
  { id: "shopInfo", icon: Store, operatorOnly: true },
  { id: "featureControl", icon: SlidersHorizontal, operatorOnly: true },
  { id: "excelImport", icon: FileSpreadsheet, superAdminOnly: true },
];

function SuccessNote({ message }: { message: string }) {
  return (
    <p className="flex items-center gap-2 text-sm font-medium text-success-foreground">
      <CheckCircle2 className="size-4 shrink-0" />
      {message}
    </p>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();
  const { hasStoreOperatorAccess, isSuperAdmin } = useAuth();
  const [active, setActive] = useState<SettingsSectionId | null>(null);

  const sections = SECTION_META.filter((section) => {
    if (section.superAdminOnly) return isSuperAdmin;
    if (section.operatorOnly) return hasStoreOperatorAccess;
    return true;
  });

  function toggleSection(id: SettingsSectionId) {
    setActive((prev) => (prev === id ? null : id));
  }

  return (
    <PosPageShell>
      <div className="mx-auto w-full max-w-3xl space-y-6 xl:max-w-4xl">
        <PageHeader
          title={t("sidebar.menu.settings")}
          description={t("pos.settings.description")}
        />

        <div className="space-y-4">
          {sections.map((section) => {
            const Icon = section.icon;
            const isOpen = active === section.id;
            return (
              <div
                key={section.id}
                className={cn(
                  "overflow-hidden rounded-xl border bg-card shadow-card transition-all",
                  isOpen
                    ? "border-primary/40 ring-1 ring-primary/15"
                    : "border-border/70",
                )}
              >
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start gap-3 p-5 text-left transition-colors hover:bg-muted/30 sm:items-center sm:gap-4 sm:p-6"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent">
                    <Icon className="size-5 text-accent-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-semibold text-card-foreground">
                      {t(`pos.settings.nav.${section.id}`)}
                    </h4>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t(`pos.settings.sectionDesc.${section.id}`)}
                    </p>
                  </div>
                  <ChevronDown
                    className={cn(
                      "mt-1 size-4 shrink-0 text-muted-foreground transition-transform sm:mt-0",
                      isOpen && "rotate-180",
                    )}
                  />
                </button>

                {isOpen && (
                  <div className="border-t border-border/60 px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
                    {section.id === "general" && <GeneralSettingsSection />}
                    {section.id === "appearance" && (
                      <AppearanceSettingsSection />
                    )}
                    {section.id === "localDevice" && (
                      <LocalDeviceSettingsSection />
                    )}
                    {section.id === "branchReceiptInfo" && (
                      <BranchReceiptInfoSettingsSection />
                    )}
                    {section.id === "shopInfo" && <ShopInfoSettingsSection />}
                    {section.id === "featureControl" && (
                      <FeatureControlSettingsSection />
                    )}
                    {section.id === "excelImport" && (
                      <ExcelImportSettingsSection />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </PosPageShell>
  );
}

function AppearanceSettingsSection() {
  const { t } = useTranslation();
  const { layoutMode, setLayoutMode } = useAppearance();

  const options: Array<{
    id: AppLayoutMode;
    icon: React.ComponentType<{ className?: string }>;
    titleKey: string;
    descKey: string;
  }> = [
    {
      id: "sidebar",
      icon: LayoutPanelLeft,
      titleKey: "pos.appearance.sidebarTitle",
      descKey: "pos.appearance.sidebarDesc",
    },
    {
      id: "modules",
      icon: LayoutGrid,
      titleKey: "pos.appearance.modulesTitle",
      descKey: "pos.appearance.modulesDesc",
    },
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t("pos.appearance.hint")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const Icon = option.icon;
          const selected = layoutMode === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setLayoutMode(option.id)}
              className={cn(
                "rounded-xl border p-4 text-left transition-all",
                selected
                  ? "border-primary bg-primary/5 ring-1 ring-primary/25"
                  : "border-border/70 hover:border-primary/30 hover:bg-muted/30",
              )}
            >
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex size-10 items-center justify-center rounded-lg",
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "bg-accent text-accent-foreground",
                  )}
                >
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">
                    {t(option.titleKey)}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {t(option.descKey)}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function GeneralSettingsSection() {
  const { t } = useTranslation();
  const { canWrite } = useAuth();
  const mutations = useAdminMutations();
  const mutation = mutations.changePassword;
  const schema = useMemo(() => getPasswordSchema(t), [t]);
  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });

  useEffect(() => {
    if (mutation.isSuccess) form.reset();
  }, [mutation.isSuccess, form]);

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        className="max-w-md space-y-3"
      >
        <FormTextField
          control={form.control}
          name="currentPassword"
          label={t("pos.settings.currentPassword")}
          type="password"
        />
        <FormTextField
          control={form.control}
          name="newPassword"
          label={t("pos.settings.newPassword")}
          type="password"
        />
        {mutation.isSuccess && (
          <SuccessNote message={t("pos.settings.passwordUpdated")} />
        )}
        <ApiErrorAlert error={mutation.error} />
        <div className="flex justify-end pt-1">
          <Button type="submit" disabled={!canWrite || mutation.isPending}>
            {t("pos.common.save")}
          </Button>
        </div>
      </form>
    </Form>
  );
}

function LocalDeviceSettingsSection() {
  const { t } = useTranslation();
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [savedLocally, setSavedLocally] = useState(false);
  const {
    setting,
    fontSize,
    scalePercent,
    paperWidthMm,
    shopDefaultWidthMm,
    save,
    reset,
  } = useReceiptPrintSettings();

  const schema = useMemo(() => getReceiptPaperSchema(t), [t]);

  const form = useForm<ReceiptPaperFormValues>({
    resolver: zodResolver(schema),
    values: settingToFormValues(setting, fontSize, scalePercent),
  });

  const mode = form.watch("mode");
  const watchedFontSize = form.watch("fontSize");
  const watchedScalePercent = form.watch("scalePercent");
  const watchedCustomWidth = form.watch("customWidthMm");
  const previewPaperWidthMm = useMemo(
    () =>
      resolvePaperWidthMm(
        formValuesToSetting({
          mode,
          customWidthMm: watchedCustomWidth,
          fontSize: watchedFontSize,
          scalePercent: watchedScalePercent,
        }),
        shopDefaultWidthMm,
      ),
    [mode, watchedCustomWidth, watchedFontSize, watchedScalePercent, shopDefaultWidthMm],
  );
  const previewIsA4 = mode === "a4";

  const fontSizeOptions = useMemo(
    () => [
      { value: "small", label: t("pos.settings.receiptFontSizeSmall") },
      { value: "medium", label: t("pos.settings.receiptFontSizeMedium") },
      { value: "large", label: t("pos.settings.receiptFontSizeLarge") },
    ],
    [t],
  );

  const paperModeOptions = useMemo(
    () => [
      {
        value: "shopDefault",
        label: t("pos.settings.receiptPaperShopDefault", {
          width: shopDefaultWidthMm ?? FALLBACK_PAPER_WIDTH_MM,
        }),
      },
      ...RECEIPT_PAPER_WIDTH_PRESETS.map((width) => ({
        value: String(width),
        label: t(`pos.settings.receiptPaperWidthOption${width}`),
      })),
      { value: "a4", label: t("pos.settings.receiptPaperOptionA4") },
      { value: "custom", label: t("pos.settings.receiptPaperOptionCustom") },
    ],
    [t, shopDefaultWidthMm],
  );

  const shopDefaultMutation = useMutation({
    mutationFn: updateStoreSettings,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.settings.store(), data);
    },
  });

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => {
          save({
            paper: formValuesToSetting(values),
            fontSize: values.fontSize,
            scalePercent: values.scalePercent,
          });
          setSavedLocally(true);
        })}
        className="max-w-md space-y-3"
      >
          <FormSelect
            control={form.control}
            name="mode"
            label={t("pos.settings.receiptPaperWidth")}
            options={paperModeOptions}
          />
          <FormSelect
            control={form.control}
            name="fontSize"
            label={t("pos.settings.receiptFontSize")}
            options={fontSizeOptions}
          />
          <div className="space-y-2">
            <p className="text-sm font-medium leading-none">
              {t("pos.settings.receiptPrintScale")}
            </p>
            <div className="flex flex-wrap gap-2">
              {RECEIPT_PRINT_SCALE_PRESETS.map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  size="sm"
                  variant={
                    watchedScalePercent === preset ? "default" : "outline"
                  }
                  onClick={() =>
                    form.setValue("scalePercent", preset, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                >
                  {t("pos.settings.receiptPrintScalePreset", {
                    value: preset,
                  })}
                </Button>
              ))}
            </div>
            <FormTextField
              control={form.control}
              name="scalePercent"
              label={t("pos.settings.receiptPrintScaleInput")}
              type="number"
            />
            <p className="text-xs text-muted-foreground">
              {t("pos.settings.receiptPrintScaleHint")}
            </p>
          </div>
          {mode === "custom" && (
            <FormTextField
              control={form.control}
              name="customWidthMm"
              label={t("pos.settings.receiptPaperCustomWidth")}
              type="number"
            />
          )}
          <p className="text-xs text-muted-foreground">
            {t("pos.settings.receiptPaperDeviceOnlyHint")}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("pos.settings.receiptPaperWidthHint")}
          </p>
          <p className="text-xs text-muted-foreground whitespace-pre-line">
            {t("pos.settings.receiptPrintDialogHint")}
          </p>
          <div className="space-y-2 pt-2">
            <p className="text-sm font-semibold">
              {t("pos.settings.receiptPreviewLabel")}
            </p>
            <ReceiptTicket
              receipt={RECEIPT_PREVIEW_SAMPLE}
              printRoot={false}
              printOverride={{
                paperWidthMm: previewPaperWidthMm,
                isA4: previewIsA4,
                fontSize: watchedFontSize,
                scalePercent: watchedScalePercent,
              }}
            />
          </div>
          {savedLocally && (
            <SuccessNote message={t("pos.settings.deviceSettingsSaved")} />
          )}
          {shopDefaultMutation.isSuccess && (
            <SuccessNote message={t("pos.settings.shopDefaultPaperSaved")} />
          )}
          <ApiErrorAlert error={shopDefaultMutation.error} />
          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset();
                setSavedLocally(false);
                shopDefaultMutation.reset();
              }}
            >
              {t("pos.settings.receiptPaperReset")}
            </Button>
            {isAdmin && (
              <Button
                type="button"
                variant="outline"
                disabled={shopDefaultMutation.isPending}
                onClick={() => {
                  setSavedLocally(false);
                  shopDefaultMutation.mutate({
                    receiptPaperWidthMm: paperWidthMm,
                  });
                }}
              >
                {t("pos.settings.receiptPaperSetShopDefault")}
              </Button>
            )}
            <Button type="submit">{t("pos.common.save")}</Button>
          </div>
        </form>
      </Form>
  );
}

function BranchReceiptInfoSettingsSection() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const { currentBranch } = useBranch();
  const schema = useMemo(() => getBranchShopSettingsSchema(t), [t]);

  const form = useForm<BranchShopSettingsFormValues>({
    resolver: zodResolver(schema),
    values: {
      name: currentBranch?.name ?? "",
      address: currentBranch?.address ?? "",
      phone: currentBranch?.phone ?? "",
      invoiceFacebook: currentBranch?.invoiceFacebook ?? "",
      invoicePaymentInfo: currentBranch?.invoicePaymentInfo ?? "",
      invoiceFooterNote: currentBranch?.invoiceFooterNote ?? "",
    },
  });

  useBranchSwitchDirtyGuard(form.formState.isDirty);

  const mutation = useMutation({
    mutationFn: updateCurrentBranchShopInfo,
    onSuccess: (branch) => {
      dispatch(updateBranchDetails(branch));
      queryClient.invalidateQueries({ queryKey: queryKeys.branches.accessible() });
    },
  });

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        className="max-w-md space-y-3"
      >
          {currentBranch?.code ? (
            <p className="text-sm text-muted-foreground">
              {t("pos.settings.branchReceiptBranchLabel", {
                code: currentBranch.code,
              })}
            </p>
          ) : null}
          <FormTextField
            control={form.control}
            name="name"
            label={t("pos.settings.shopName")}
          />
          <FormTextareaField
            control={form.control}
            name="address"
            label={t("pos.settings.shopAddress")}
            rows={3}
          />
          <FormTextField
            control={form.control}
            name="phone"
            label={t("pos.settings.shopPhone")}
            placeholder={t("pos.settings.shopPhonePlaceholder")}
          />
          <FormTextField
            control={form.control}
            name="invoiceFacebook"
            label={t("pos.settings.invoiceFacebook")}
            placeholder={t("pos.settings.invoiceFacebookPlaceholder")}
          />
          <FormTextareaField
            control={form.control}
            name="invoicePaymentInfo"
            label={t("pos.settings.invoicePaymentInfo")}
            rows={3}
            placeholder={t("pos.settings.invoicePaymentInfoPlaceholder")}
          />
          <FormTextareaField
            control={form.control}
            name="invoiceFooterNote"
            label={t("pos.settings.invoiceFooterNote")}
            rows={4}
            placeholder={t("pos.settings.invoiceFooterNotePlaceholder")}
          />
          <p className="text-xs text-muted-foreground">
            {t("pos.settings.branchReceiptHint")}
          </p>
          {mutation.isSuccess && (
            <SuccessNote message={t("pos.settings.branchReceiptSaved")} />
          )}
          <ApiErrorAlert error={mutation.error} />
          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              disabled={mutation.isPending || !currentBranch}
            >
              {t("pos.common.save")}
            </Button>
          </div>
        </form>
      </Form>
  );
}

function ShopInfoSettingsSection() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({
    queryKey: queryKeys.settings.store(),
    queryFn: getStoreSettings,
  });

  const schema = useMemo(
    () =>
      getShopSettingsSchema(t).pick({
        shopName: true,
        shopAddress: true,
        shopPhone: true,
      }),
    [t],
  );

  const form = useForm<
    Pick<ShopSettingsFormValues, "shopName" | "shopAddress" | "shopPhone">
  >({
    resolver: zodResolver(schema),
    values: {
      shopName: settingsQuery.data?.shopName ?? "",
      shopAddress: settingsQuery.data?.shopAddress ?? "",
      shopPhone: settingsQuery.data?.shopPhone ?? "",
    },
  });

  const mutation = useMutation({
    mutationFn: updateStoreSettings,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.settings.store(), data);
    },
  });

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        className="max-w-md space-y-3"
      >
          <FormTextField
            control={form.control}
            name="shopName"
            label={t("pos.settings.shopName")}
          />
          <FormTextareaField
            control={form.control}
            name="shopAddress"
            label={t("pos.settings.shopAddress")}
            rows={3}
          />
          <FormTextField
            control={form.control}
            name="shopPhone"
            label={t("pos.settings.shopPhone")}
            placeholder={t("pos.settings.shopPhonePlaceholder")}
          />
          <p className="text-xs text-muted-foreground">
            {t("pos.settings.shopHint")}
          </p>
          {mutation.isSuccess && (
            <SuccessNote message={t("pos.settings.shopSettingsSaved")} />
          )}
          <ApiErrorAlert error={mutation.error || settingsQuery.error} />
          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              disabled={mutation.isPending || settingsQuery.isLoading}
            >
              {t("pos.common.save")}
            </Button>
          </div>
        </form>
      </Form>
  );
}

function FeatureControlSettingsSection() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const schema = useMemo(() => getPointsSettingsSchema(t), [t]);
  const settingsQuery = useQuery({
    queryKey: queryKeys.settings.store(),
    queryFn: getStoreSettings,
  });

  const form = useForm<PointsSettingsFormValues>({
    resolver: zodResolver(schema),
    values: {
      pointsCashbackPercent: settingsQuery.data?.pointsCashbackPercent ?? 0.1,
    },
  });

  const mutation = useMutation({
    mutationFn: updateStoreSettings,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.settings.store(), data);
    },
  });

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        className="max-w-md space-y-3"
      >
          <FormTextField
            control={form.control}
            name="pointsCashbackPercent"
            label={t("pos.settings.pointsCashbackPercent")}
            type="number"
            min={0}
          />
          <p className="text-xs text-muted-foreground">
            {t("pos.settings.pointsCashbackHint")}
          </p>
          {mutation.isSuccess && (
            <SuccessNote message={t("pos.settings.pointsSettingsSaved")} />
          )}
          <ApiErrorAlert error={mutation.error || settingsQuery.error} />
          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              disabled={mutation.isPending || settingsQuery.isLoading}
            >
              {t("pos.common.save")}
            </Button>
          </div>
        </form>
      </Form>
  );
}

function ExcelImportSettingsSection() {
  const { t } = useTranslation();

  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">
        {t("pos.settings.excelImportDescription")}
      </p>
      <ProductExcelPanel />
    </div>
  );
}
