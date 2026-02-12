import type { ContentBundle } from './schemas';

export const DEFAULT_QUESTION_BANK = {
  questions: [
    {
      questionId: 'emotion_now',
      type: 'single' as const,
      text: {
        he: 'מה אתה מרגיש עכשיו?',
        en: 'What are you feeling right now?',
      },
      helperText: {
        he: 'בחר את הרגש הדומיננטי ביותר כרגע',
        en: 'Choose the most dominant feeling at this moment',
      },
      choices: [
        { value: 'angry', label: { he: 'כועס', en: 'Angry' } },
        { value: 'hurt', label: { he: 'פגוע', en: 'Hurt' } },
        { value: 'frustrated', label: { he: 'מתוסכל', en: 'Frustrated' } },
        { value: 'sad', label: { he: 'עצוב', en: 'Sad' } },
        { value: 'calm', label: { he: 'רגוע', en: 'Calm' } },
      ],
      validation: { required: true },
    },
    {
      questionId: 'trigger_point',
      type: 'text' as const,
      text: {
        he: 'מה היה הרגע שהדליק את השיחה?',
        en: 'What was the moment that triggered the conflict?',
      },
      helperText: {
        he: 'תאר בקצרה את הרגע שהתחיל את ההסלמה',
        en: 'Briefly describe the moment the escalation started',
      },
      validation: { required: true, minLength: 3, maxLength: 280 },
    },
    {
      questionId: 'need_underneath',
      type: 'text' as const,
      text: {
        he: 'איזה צורך שלך לא קיבל מענה?',
        en: 'Which of your needs was not met?',
      },
      helperText: {
        he: 'לדוגמה: הערכה, זמן, ביטחון, הקשבה',
        en: 'For example: appreciation, time, safety, being heard',
      },
      validation: { required: true, maxLength: 200 },
    },
    {
      questionId: 'heat_scale',
      type: 'scale' as const,
      text: {
        he: 'כמה חם אתה מרגיש כרגע?',
        en: 'How heated do you feel right now?',
      },
      helperText: {
        he: '1 = רגוע, 5 = מוצף לגמרי',
        en: '1 = calm, 5 = overwhelmed',
      },
      validation: {
        required: true,
        scale: { min: 1, max: 5, step: 1 },
      },
    },
    {
      questionId: 'low_feeling_word',
      type: 'single' as const,
      text: {
        he: 'בחר מילה אחת לרגש שלך עכשיו',
        en: 'Pick one word for what you feel right now',
      },
      helperText: {
        he: 'הקשיבו לגוף ולנשימה',
        en: 'Listen to your body and breath',
      },
      choices: [
        { value: 'angry', label: { he: 'כועס/ת', en: 'Angry' } },
        { value: 'hurt', label: { he: 'פגוע/ה', en: 'Hurt' } },
        { value: 'stressed', label: { he: 'לחוץ/ה', en: 'Stressed' } },
        { value: 'sad', label: { he: 'עצוב/ה', en: 'Sad' } },
        { value: 'calm', label: { he: 'רגוע/ה', en: 'Calm' } },
      ],
      validation: { required: true },
    },
    {
      questionId: 'low_intent',
      type: 'single' as const,
      text: {
        he: 'מה הכוונה שלך בשיחה הזו?',
        en: 'What is your intention in this conversation?',
      },
      helperText: {
        he: 'בחרו מה תרצו להשיג',
        en: 'Choose what you want to achieve',
      },
      choices: [
        { value: 'understand', label: { he: 'להבין', en: 'Understand' } },
        { value: 'be_understood', label: { he: 'להיות מובן/ת', en: 'Be understood' } },
        { value: 'solve', label: { he: 'לפתור', en: 'Solve' } },
        { value: 'reconnect', label: { he: 'להתחבר מחדש', en: 'Reconnect' } },
        { value: 'pause', label: { he: 'לעצור', en: 'Pause' } },
      ],
      validation: { required: true },
    },
    {
      questionId: 'mid_need_now',
      type: 'single' as const,
      text: {
        he: 'איזה צורך הכי חזק אצלך כרגע?',
        en: 'Which need is strongest for you right now?',
      },
      helperText: {
        he: 'הכירו בצורך האמיתי שלכם',
        en: 'Acknowledge your real need',
      },
      choices: [
        { value: 'appreciation', label: { he: 'הערכה', en: 'Appreciation' } },
        { value: 'respect', label: { he: 'כבוד', en: 'Respect' } },
        { value: 'being_heard', label: { he: 'להיות נשמע/ת', en: 'Being heard' } },
        { value: 'clarity', label: { he: 'בהירות', en: 'Clarity' } },
        { value: 'space', label: { he: 'מרחב', en: 'Space' } },
        { value: 'safety', label: { he: 'ביטחון', en: 'Safety' } },
      ],
      validation: { required: true },
    },
    {
      questionId: 'mid_rephrase',
      type: 'text' as const,
      text: {
        he: "כתוב משפט אחד מחדש בצורה רכה: 'אני מרגיש/ה ___ ואני צריך/ה ___'",
        en: "Rewrite one sentence softly: 'I feel ___ and I need ___'",
      },
      helperText: {
        he: 'נסו לבטא את עצמכם בלי האשמה',
        en: 'Try to express yourself without blame',
      },
      validation: { required: true, maxLength: 140 },
    },
    {
      questionId: 'high_pause_ack',
      type: 'single' as const,
      text: {
        he: 'עצירה של 60 שניות. מסכימים לעצור רגע לנשימה?',
        en: '60-second pause. Can you agree to pause and breathe?',
      },
      helperText: {
        he: 'הפסקה קצרה יכולה למנוע הסלמה',
        en: 'A short break can prevent escalation',
      },
      choices: [
        { value: 'yes_pause', label: { he: 'כן, בואו נעצור', en: 'Yes, let\'s pause' } },
        { value: 'no_pause', label: { he: 'לא עכשיו', en: 'Not now' } },
      ],
      validation: { required: true },
    },
    {
      questionId: 'high_boundary_request',
      type: 'single' as const,
      text: {
        he: 'מה הגבול הבריא עכשיו?',
        en: 'What is the healthiest boundary right now?',
      },
      helperText: {
        he: 'בחרו גבול שיעזור לשניכם',
        en: 'Choose a boundary that helps both of you',
      },
      choices: [
        { value: 'pause_5_min', label: { he: 'הפסקה של 5 דקות', en: 'Pause for 5 minutes' } },
        { value: 'speak_slower', label: { he: 'לדבר לאט יותר', en: 'Speak slower' } },
        { value: 'one_person_at_time', label: { he: 'אחד מדבר בכל פעם', en: 'One person at a time' } },
        { value: 'continue_later', label: { he: 'נמשיך אח"כ', en: 'Continue later' } },
        { value: 'stop_now', label: { he: 'עוצרים עכשיו', en: 'Stop now' } },
      ],
      validation: { required: true },
    },
  ],
};

export const DEFAULT_FLOWS = {
  flows: [
    {
      flowId: 'live_conflict_v1',
      startStepId: 's1',
      steps: [
        {
          stepId: 's1',
          questionId: 'emotion_now',
          next: [{ when: { any: true }, goTo: 's2' }],
        },
        {
          stepId: 's2',
          questionId: 'heat_scale',
          next: [
            { when: { eq: 5 }, goTo: 'break_trigger' },
            { when: { any: true }, goTo: 's3' },
          ],
        },
        {
          stepId: 's3',
          questionId: 'trigger_point',
          next: [{ when: { any: true }, goTo: 's4' }],
        },
        {
          stepId: 's4',
          questionId: 'need_underneath',
          next: [{ when: { any: true }, goTo: 'end' }],
        },
      ],
    },
  ],
};

export const DEFAULT_SCORING_RULES = {
  rules: {
    autoBreak: {
      heatStateTriggers: ['dangerous'],
      highSustainedSeconds: 8,
    },
  },
};

export const DEFAULT_REPAIR_TASKS = {
  tasks: [
    {
      taskId: 'pause_90',
      title: {
        he: 'הפסקת 90 שניות',
        en: '90-Second Pause',
      },
      description: {
        he: 'שבו בשקט, קחו נשימות עמוקות, ואל תנסו לפתור כלום. רק להרגיע את הגוף.',
        en: 'Sit silently, take deep breaths, and do not try to solve anything. Just regulate your nervous system.',
      },
      durationMinutes: 2,
      tags: ['regulation'],
    },
    {
      taskId: 'appreciation_reset',
      title: {
        he: 'משפט הערכה אחד',
        en: 'One Appreciation Reset',
      },
      description: {
        he: 'כל אחד אומר דבר אחד שהוא מעריך בשני, גם אם כרגע קשה.',
        en: 'Each partner says one thing they appreciate about the other, even if it feels difficult.',
      },
      durationMinutes: 3,
      tags: ['repair'],
    },
  ],
};

export const DEFAULT_AI_REPORT_SCHEMA = {
  requiredKeys: [
    'title',
    'situation_summary',
    'what_to_do_now',
    'questions_to_ask_next',
    'micro_script',
    'repair_suggestion',
    'risk_flag',
    'language',
  ],
};

export const DEFAULT_APP_CONFIG = {
  defaults: {
    flowId: 'live_conflict_v1',
  },
  limits: {
    maxAnswerLength: 280,
  },
};

export const DEFAULT_HEAT_QUESTIONS = {
  cooldowns: { low: 60, mid: 45, high: 25 },
  bands: {
    low: {
      interventions: [
        { id: 'low_reflect_1', questionId: 'low_feeling_word', priority: 1 },
        { id: 'low_intent_1', questionId: 'low_intent', priority: 2 },
      ],
    },
    mid: {
      interventions: [
        { id: 'mid_need_1', questionId: 'mid_need_now', priority: 1 },
        { id: 'mid_rephrase_1', questionId: 'mid_rephrase', priority: 2 },
      ],
    },
    high: {
      interventions: [
        { id: 'high_pause_1', questionId: 'high_pause_ack', priority: 1 },
        { id: 'high_boundary_1', questionId: 'high_boundary_request', priority: 2 },
      ],
    },
  },
};

export const DEFAULT_SESSION_SETUP = {
  version: 1,
  topics: [
    { id: 'money', label: { en: 'Money & Finances', he: 'כסף וכלכלה' } },
    { id: 'chores', label: { en: 'Household Chores', he: 'מטלות בית' } },
    { id: 'parenting', label: { en: 'Parenting', he: 'הורות' } },
    { id: 'intimacy', label: { en: 'Intimacy', he: 'אינטימיות' } },
    { id: 'communication', label: { en: 'Communication', he: 'תקשורת' } },
    { id: 'in_laws', label: { en: 'In-Laws / Family', he: 'משפחה מורחבת' } },
    { id: 'work_life', label: { en: 'Work-Life Balance', he: 'איזון עבודה-חיים' } },
    { id: 'trust', label: { en: 'Trust', he: 'אמון' } },
    { id: 'jealousy', label: { en: 'Jealousy', he: 'קנאה' } },
    { id: 'future_plans', label: { en: 'Future Plans', he: 'תוכניות לעתיד' } },
    { id: 'other', label: { en: 'Other', he: 'אחר' } },
  ],
  goals: [
    { id: 'understand', label: { en: 'Understand each other', he: 'להבין אחד את השני' } },
    { id: 'find_solution', label: { en: 'Find a solution', he: 'למצוא פתרון' } },
    { id: 'calm_down', label: { en: 'Calm down together', he: 'להירגע יחד' } },
    { id: 'be_heard', label: { en: 'Feel heard', he: 'להרגיש שמקשיבים לי' } },
    { id: 'set_boundary', label: { en: 'Set a boundary', he: 'להציב גבול' } },
    { id: 'apologize', label: { en: 'Apologize or repair', he: 'להתנצל או לתקן' } },
    { id: 'reconnect', label: { en: 'Reconnect emotionally', he: 'להתחבר מחדש רגשית' } },
  ],
  avoids: [
    { id: 'yelling', label: { en: 'Yelling', he: 'צעקות' } },
    { id: 'blaming', label: { en: 'Blaming', he: 'האשמות' } },
    { id: 'stonewalling', label: { en: 'Stonewalling', he: 'התעלמות / שתיקה' } },
    { id: 'sarcasm', label: { en: 'Sarcasm', he: 'ציניות' } },
    { id: 'bringing_past', label: { en: 'Bringing up the past', he: 'העלאת העבר' } },
    { id: 'threats', label: { en: 'Threats', he: 'איומים' } },
  ],
  needs: [
    { id: 'safety', label: { en: 'Feeling safe', he: 'תחושת ביטחון' } },
    { id: 'respect', label: { en: 'Respect', he: 'כבוד' } },
    { id: 'appreciation', label: { en: 'Appreciation', he: 'הערכה' } },
    { id: 'space', label: { en: 'Personal space', he: 'מרחב אישי' } },
    { id: 'connection', label: { en: 'Connection', he: 'חיבור' } },
    { id: 'honesty', label: { en: 'Honesty', he: 'כנות' } },
    { id: 'support', label: { en: 'Support', he: 'תמיכה' } },
    { id: 'autonomy', label: { en: 'Autonomy', he: 'עצמאות' } },
  ],
  triggers: [
    { id: 'tone', label: { en: 'Tone of voice', he: 'טון הדיבור' } },
    { id: 'dismissal', label: { en: 'Being dismissed', he: 'להיות מבוטל/ת' } },
    { id: 'interruption', label: { en: 'Interruptions', he: 'הפרעות' } },
    { id: 'eye_roll', label: { en: 'Eye rolling', he: 'גלגול עיניים' } },
    { id: 'silence', label: { en: 'Silent treatment', he: 'שתיקה עונשית' } },
    { id: 'comparison', label: { en: 'Comparisons', he: 'השוואות' } },
    { id: 'defensiveness', label: { en: 'Defensiveness', he: 'התגוננות' } },
  ],
  limits: {
    maxOptionalContextLen: 140,
    maxMultiSelect: 5,
  },
};

export const DEFAULT_BUNDLE: ContentBundle = {
  questionBank: DEFAULT_QUESTION_BANK as ContentBundle['questionBank'],
  flows: DEFAULT_FLOWS as ContentBundle['flows'],
  scoringRules: DEFAULT_SCORING_RULES,
  repairTasks: DEFAULT_REPAIR_TASKS,
  aiReportSchema: DEFAULT_AI_REPORT_SCHEMA,
  appConfig: DEFAULT_APP_CONFIG,
  sessionSetup: DEFAULT_SESSION_SETUP,
  heatQuestions: DEFAULT_HEAT_QUESTIONS,
  versionMap: {
    question_bank: 0,
    flows: 0,
    scoring_rules: 0,
    repair_tasks: 0,
    ai_report_schema: 0,
    app_config: 0,
    session_setup: 0,
    heat_questions: 0,
  },
};
