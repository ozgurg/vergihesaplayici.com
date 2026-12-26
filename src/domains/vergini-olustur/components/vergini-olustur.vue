<template>
    <div
        :aria-expanded="results ? 'true' : 'false'"
        class="calculator">
        <div class="container">
            <div class="calculator-box">
                <div class="calculator-box-left">
                    <form
                        ref="formEl"
                        :aria-label="props.calculatorPage.title"
                        @submit.prevent="onSubmit()"
                        class="calculator-form">
                        <form-group label="Vergisiz tutar">
                            <form-control-number
                                v-model="form.basePrice"
                                :required="true" />
                        </form-group>

                        <div>
                            <form-group label="Vergi kalemleri">
                                <!--
                                animation = $duration-long
                                easing = $timing-normal
                                -->
                                <VueDraggable
                                    v-model="form.taxItems"
                                    :animation="375"
                                    handle="[data-sortable-handle]"
                                    ghost-class="data-sortable-ghost"
                                    easing="cubic-bezier(.25, .8, .25, 1)"
                                    target=".tax-items">
                                    <transition-group
                                        name="list-transition"
                                        tag="div"
                                        class="tax-items">
                                        <template v-for="(_taxItem, index) in form.taxItems" :key="_taxItem.id">
                                            <vergini-olustur-form-tax-item
                                                v-model:is-delete-mode="isDeleteMode"
                                                @click:delete="deleteTaxItem(_taxItem.id)"
                                                @move:up="moveTaxItemUp(index)"
                                                @move:down="moveTaxItemDown(index)"
                                                :tax-item="_taxItem"
                                                :EXCHANGE_RATES="props.EXCHANGE_RATES" />
                                        </template>
                                    </transition-group>
                                </VueDraggable>
                            </form-group>
                            <form-button
                                @click="addTaxItem()"
                                scale="small"
                                type="button"
                                class="w-100"
                                variant="outlined">
                                Yeni kalem ekle
                            </form-button>
                        </div>

                        <form-button
                            class="w-100"
                            type="submit">
                            Hesapla
                        </form-button>
                    </form>
                </div>

                <template v-if="results !== null">
                    <transition name="calculator-results-transition">
                        <div ref="resultsEl" class="calculator-box-right">
                            <heading-3 tag="h2">
                                Hesaplama sonuçları
                            </heading-3>
                            <div class="calculator-results">
                                <lazy-calculator-result-list
                                    :items="resultList!" />

                                <lazy-calculator-quick-share
                                    :url="props.calculatorPage.url"
                                    @click:other="isCalculatorShareModalOpened = true" />

                                <lazy-calculator-share-modal
                                    v-model="isCalculatorShareModalOpened"
                                    :link="{
                                        url: props.calculatorPage.url
                                    }"
                                    :screenshot="{
                                        calculatorTitle: props.calculatorPage.title,
                                        screenshotData: screenshotData!
                                    }" />
                            </div>
                        </div>
                    </transition>
                </template>
            </div>
        </div>
    </div>

    <go-to-calculator-button
        :calculator-container="formEl!"
        :results-container="resultsEl!" />
</template>

<script lang="ts" setup>
import type { CalculatorPage } from "@/types/page-def.js";
import type { ExchangeRates } from "@/types/common.js";
import type { CalculationResults, Form, ResultList, ScreenshotData, TaxItem } from "@/domains/vergini-olustur/types.js";
import { calculateResults } from "@/domains/vergini-olustur/utils/calculate-results.js";
import { pickRandomPlaceholder } from "@/domains/vergini-olustur/utils/pick-random-placeholder.js";
import { VueDraggable } from "vue-draggable-plus";

let lastId = 0;

export type Props = {
    EXCHANGE_RATES: ExchangeRates;
    calculatorPage: CalculatorPage;
}

export type UITaxItem = TaxItem & {
    id: number;
    placeholder: string;
};

const props = defineProps<Props>();

const formEl = useTemplateRef<HTMLFormElement>("formEl");
const resultsEl = useTemplateRef<HTMLElement>("resultsEl");

const form = reactive<Form<UITaxItem>>({
    basePrice: 0,
    taxItems: [
        {
            id: lastId,
            name: "",
            rate: 0,
            rateType: "percent",
            rateTypeUnitCurrency: "TRY",
            baseAmountMode: "base-amount",
            placeholder: pickRandomPlaceholder()
        }
    ]
});
const results = ref<CalculationResults | null>(null);
const resultList = ref<ResultList | null>(null);
const screenshotData = ref<ScreenshotData | null>(null);
const isCalculatorShareModalOpened = ref<boolean>(false);
const isDeleteMode = ref<boolean>(false);

const addTaxItem = (): void => {
    form.taxItems.push({
        id: ++lastId,
        name: "",
        rate: 0,
        rateType: "percent",
        rateTypeUnitCurrency: "TRY",
        baseAmountMode: "previous-amount",
        placeholder: pickRandomPlaceholder()
    });
};

const deleteTaxItem = (id: number): void => {
    form.taxItems = form.taxItems.filter(_taxItem => _taxItem.id !== id);
    if (form.taxItems.length === 0) {
        isDeleteMode.value = false;
    }
};

const moveTaxItemUp = (index: number): void => {
    if (index <= 0 || index >= form.taxItems.length) {
        return;
    }

    const currentItem = form.taxItems[index];
    const previousItem = form.taxItems[index - 1];
    if (!currentItem || !previousItem) {
        return;
    }

    form.taxItems.splice(index - 1, 2, currentItem, previousItem);

    nextTick(() => {
        const newButton = document.querySelector(`[data-sortable-handle]:nth-child(${index})`) as HTMLButtonElement;
        if (newButton) {
            newButton.focus();
        }
    });
};

const moveTaxItemDown = (index: number): void => {
    if (index < 0 || index >= form.taxItems.length - 1) {
        return;
    }

    const currentItem = form.taxItems[index];
    const nextItem = form.taxItems[index + 1];
    if (!currentItem || !nextItem) {
        return;
    }

    form.taxItems.splice(index, 2, nextItem, currentItem);

    nextTick(() => {
        const newButton = document.querySelector(`[data-sortable-handle]:nth-child(${index + 2})`) as HTMLButtonElement;
        if (newButton) {
            newButton.focus();
        }
    });
};

const calculate = (): void => {
    const {
        results: calculatedResults,
        resultList: calculatedResultList,
        screenshotData: calculatedScreenshotData
    } = calculateResults({
        form,
        exchangeRates: props.EXCHANGE_RATES
    });

    results.value = calculatedResults;
    resultList.value = calculatedResultList;
    screenshotData.value = calculatedScreenshotData;
};

const onSubmit = (): void => {
    const isFormValid = formEl.value?.checkValidity() ?? false;
    if (isFormValid) {
        calculate();
    }
};

const handleKeydown = (_event: KeyboardEvent): void => {
    if (isDeleteMode.value && _event.code === "Escape") {
        isDeleteMode.value = false;
    }
};

onMounted(() => {
    document.addEventListener("keydown", handleKeydown);

    onUnmounted(() => {
        document.removeEventListener("keydown", handleKeydown);
    });
});
</script>

<style lang="scss" scoped>
.tax-items {
    counter-reset: tax-item-count;
    margin-block-end: var(--vh-spacer);
    display: flex;
    flex-direction: column;
    @include vh-media-breakpoint-up(sm) {
        gap: calc(var(--vh-spacer) * .75)
    }
}

.list-transition {
    &-enter-active,
    &-leave-active {
        transition: vh-transition(transform, var(--vh-duration-longer), var(--vh-timing-spring)), vh-transition(opacity, var(--vh-duration-longer))
    }
    &-enter-from {
        transform: translateX(-4rem);
        opacity: 0
    }
    &-enter-to {
        transform: translateX(0);
        opacity: 1
    }
    &-leave-from {
        transform: translateX(0);
        opacity: 1
    }
    &-leave-to {
        transform: translateX(4rem);
        opacity: 0
    }
}
</style>
