import { buildLetterSkeleton } from './letter-skeleton';

describe('buildLetterSkeleton (own letter skeleton builder)', () => {
  it('fills every paragraph when all answers are provided', () => {
    const text = buildLetterSkeleton({
      answers: {
        whoAreYou: 'студент из Алматы',
        whyField: 'компьютерные науки',
        keyExperience: 'разработка мобильных приложений',
        achievement: 'победа на олимпиаде по информатике',
        whyUniversity: 'сильная исследовательская база',
        goals: 'открыть свою IT-компанию',
        whyYou: 'упорство и опыт командной работы',
      },
      targetUniversity: 'Технический университет Мюнхена',
    });

    expect(text).toContain('студент из Алматы');
    expect(text).toContain('компьютерные науки');
    expect(text).toContain('победа на олимпиаде по информатике');
    expect(text).toContain('Технический университет Мюнхена');
    expect(text).toContain('открыть свою IT-компанию');
    expect(text).not.toContain('[');
  });

  it('inserts bracketed hints for empty answers', () => {
    const text = buildLetterSkeleton({ answers: {} });
    expect(text).toContain('[');
    expect(text.split('\n\n')).toHaveLength(5);
  });

  it('builds an english skeleton when language is en', () => {
    const text = buildLetterSkeleton({
      answers: { whoAreYou: 'a student from Kazakhstan' },
      language: 'en',
    });
    expect(text).toContain('My name is a student from Kazakhstan');
    expect(text).toContain('[name your field and why it interests you]');
  });
});
