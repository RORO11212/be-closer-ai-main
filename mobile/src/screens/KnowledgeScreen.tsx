import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Animated,
  I18nManager,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { useI18nStore } from '../stores/i18nStore';
import { ScreenWrapper } from '../components/ui';
import { listKnowledgeQuestions } from '../firestore';
import type { KnowledgeQuestionDoc, KnowledgeCategory } from '../firestore/schema';

const CATEGORIES: KnowledgeCategory[] = [
  'real_time_conflict_awareness',
  'non_violent_communication',
  'emotional_regulation',
  'relationship_dynamics',
  'truth_and_emotional_safety',
  'professional_risk_boundaries',
];

type QuestionWithId = KnowledgeQuestionDoc & { id: string };

export default function KnowledgeScreen() {
  const { colors, spacing, typography, radius } = useAppTheme();
  const { t } = useTranslation();
  const locale = useI18nStore((s) => s.locale);
  const isRTL = locale === 'he';

  const [selectedCategory, setSelectedCategory] = useState<KnowledgeCategory>(CATEGORIES[0]);
  const [questions, setQuestions] = useState<QuestionWithId[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [loadedCategories, setLoadedCategories] = useState<Set<KnowledgeCategory>>(new Set());
  const [categoryCache, setCategoryCache] = useState<Record<string, QuestionWithId[]>>({});

  const categoryScrollRef = useRef<ScrollView>(null);

  const fetchQuestions = useCallback(async (category: KnowledgeCategory, force = false) => {
    if (!force && categoryCache[category]) {
      setQuestions(categoryCache[category]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await listKnowledgeQuestions({ category });
      setQuestions(result);
      setCategoryCache((prev) => ({ ...prev, [category]: result }));
      setLoadedCategories((prev) => new Set(prev).add(category));
    } catch (err: any) {
      setError(err.message || t('knowledge.errorLoading'));
    } finally {
      setLoading(false);
    }
  }, [categoryCache, t]);

  const handleCategoryChange = useCallback((category: KnowledgeCategory) => {
    setSelectedCategory(category);
    setSearch('');
    setExpandedIds(new Set());
    fetchQuestions(category);
  }, [fetchQuestions]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchQuestions(selectedCategory, true);
    setRefreshing(false);
  }, [fetchQuestions, selectedCategory]);

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    fetchQuestions(selectedCategory);
  }, []);

  const filteredQuestions = useMemo(() => {
    if (!search.trim()) return questions;
    const term = search.toLowerCase();
    return questions.filter((q) => {
      const qText = (q.question[locale] || q.question.en).toLowerCase();
      const aText = (q.expertAnswer[locale] || q.expertAnswer.en).toLowerCase();
      const tags = (q.tags || []).join(' ').toLowerCase();
      return qText.includes(term) || aText.includes(term) || tags.includes(term);
    });
  }, [questions, search, locale]);

  const getRiskBadge = (level: string | undefined) => {
    if (!level) return null;
    const config: Record<string, { bg: string; text: string; label: string }> = {
      high: { bg: colors.dangerLight, text: colors.danger, label: t('knowledge.riskHigh') },
      medium: { bg: colors.warningLight, text: colors.warning, label: t('knowledge.riskMedium') },
      low: { bg: colors.successLight, text: colors.success, label: t('knowledge.riskLow') },
    };
    const c = config[level];
    if (!c) return null;
    return (
      <View style={[styles.riskBadge, { backgroundColor: c.bg, borderRadius: radius.full }]}>
        <Text style={[styles.riskText, { color: c.text }]}>{c.label}</Text>
      </View>
    );
  };

  return (
    <ScreenWrapper>
      <View style={{ flex: 1 }}>
        <View style={{ marginBottom: spacing.sm }}>
          <Text style={[typography.h2, { color: colors.text, writingDirection: isRTL ? 'rtl' : 'ltr', textAlign: isRTL ? 'right' : 'left' }]}>
            {t('knowledge.title')}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2, writingDirection: isRTL ? 'rtl' : 'ltr', textAlign: isRTL ? 'right' : 'left' }]}>
            {t('knowledge.subtitle')}
          </Text>
        </View>

        <View style={[styles.searchContainer, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, borderColor: colors.border, marginBottom: spacing.sm }]}>
          <Ionicons name="search" size={18} color={colors.textTertiary} style={{ marginRight: isRTL ? 0 : spacing.sm, marginLeft: isRTL ? spacing.sm : 0 }} />
          <TextInput
            style={[styles.searchInput, { color: colors.text, textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr' }]}
            placeholder={t('knowledge.searchPlaceholder')}
            placeholderTextColor={colors.textTertiary}
            value={search}
            onChangeText={setSearch}
            data-testid="input-knowledge-search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} data-testid="button-clear-search">
              <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          ref={categoryScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ maxHeight: 44, marginBottom: spacing.sm }}
          contentContainerStyle={{ paddingHorizontal: 2, gap: spacing.sm }}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = cat === selectedCategory;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => handleCategoryChange(cat)}
                style={[
                  styles.categoryTab,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surfaceAlt,
                    borderRadius: radius.full,
                    borderWidth: 1,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
                data-testid={`button-category-${cat}`}
              >
                <Text
                  style={[
                    styles.categoryText,
                    { color: isSelected ? colors.onPrimary : colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {t(`knowledge.categories.${cat}`)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading && !refreshing ? (
          <View style={styles.centeredContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: spacing.sm }]}>
              {t('common.loading')}
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centeredContainer}>
            <Ionicons name="alert-circle-outline" size={48} color={colors.danger} />
            <Text style={[typography.body, { color: colors.text, marginTop: spacing.sm, textAlign: 'center' }]}>
              {t('knowledge.errorLoading')}
            </Text>
            <TouchableOpacity
              onPress={() => fetchQuestions(selectedCategory, true)}
              style={[styles.retryButton, { backgroundColor: colors.primary, borderRadius: radius.md, marginTop: spacing.md }]}
              data-testid="button-retry"
            >
              <Text style={{ color: colors.onPrimary, fontWeight: '600' }}>{t('common.retry')}</Text>
            </TouchableOpacity>
          </View>
        ) : filteredQuestions.length === 0 ? (
          <View style={styles.centeredContainer}>
            <Ionicons name="search-outline" size={48} color={colors.textTertiary} />
            <Text style={[typography.body, { color: colors.text, marginTop: spacing.sm }]}>
              {t('knowledge.noResults')}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4, textAlign: 'center' }]}>
              {t('knowledge.noResultsDesc')}
            </Text>
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: spacing.xl }}
          >
            {filteredQuestions.map((q, idx) => {
              const isExpanded = expandedIds.has(q.id);
              const questionText = q.question[locale] || q.question.en;
              const answerText = q.expertAnswer[locale] || q.expertAnswer.en;

              return (
                <TouchableOpacity
                  key={q.id}
                  onPress={() => toggleExpand(q.id)}
                  activeOpacity={0.7}
                  style={[
                    styles.questionCard,
                    {
                      backgroundColor: colors.surface,
                      borderRadius: radius.lg,
                      borderWidth: 1,
                      borderColor: isExpanded ? colors.primaryLight : colors.border,
                      marginBottom: spacing.sm,
                      padding: spacing.md,
                    },
                  ]}
                  data-testid={`card-question-${q.id}`}
                >
                  <View style={[styles.questionHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          typography.bodyBold,
                          {
                            color: colors.text,
                            writingDirection: isRTL ? 'rtl' : 'ltr',
                            textAlign: isRTL ? 'right' : 'left',
                          },
                        ]}
                      >
                        {questionText}
                      </Text>
                    </View>
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color={colors.textTertiary}
                      style={{ marginLeft: isRTL ? 0 : spacing.sm, marginRight: isRTL ? spacing.sm : 0 }}
                    />
                  </View>

                  <View style={[styles.metaRow, { flexDirection: isRTL ? 'row-reverse' : 'row', marginTop: spacing.sm }]}>
                    {getRiskBadge(q.riskLevel)}
                    {(q.tags || []).slice(0, 3).map((tag) => (
                      <View
                        key={tag}
                        style={[styles.tagChip, { backgroundColor: colors.surfaceAlt, borderRadius: radius.full }]}
                      >
                        <Text style={[styles.tagText, { color: colors.textSecondary }]}>{tag}</Text>
                      </View>
                    ))}
                  </View>

                  {isExpanded && (
                    <View style={[styles.answerContainer, { borderTopColor: colors.border, marginTop: spacing.md, paddingTop: spacing.md }]}>
                      <Text
                        style={[
                          typography.body,
                          {
                            color: colors.textSecondary,
                            lineHeight: 24,
                            writingDirection: isRTL ? 'rtl' : 'ltr',
                            textAlign: isRTL ? 'right' : 'left',
                          },
                        ]}
                      >
                        {answerText}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
  },
  centeredContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  questionCard: {},
  questionHeader: {
    alignItems: 'flex-start',
  },
  metaRow: {
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  riskBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  riskText: {
    fontSize: 11,
    fontWeight: '600',
  },
  tagChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '500',
  },
  answerContainer: {
    borderTopWidth: 1,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
});
