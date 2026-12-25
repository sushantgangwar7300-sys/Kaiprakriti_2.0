import heroHills from '../assets/images/v14_hero_hills_1798197389087.jpg';
import topicCbam from '../assets/images/v14_topic_cbam_1798197387055.jpg';
import topicBrsr from '../assets/images/v14_topic_brsr_1798197389668.jpg';
import topicGhg from '../assets/images/v14_topic_ghg_1798197388074.jpg';
import topicCarbon from '../assets/images/v14_topic_carbon_1798197390313.jpg';
import topicAcademy from '../assets/images/v14_topic_academy_1798197391807.jpg';

export const V14_MEDIA = {
  hills: heroHills,
  topic0: topicCbam, // CBAM export warehouse
  topic1: topicBrsr, // BRSR calculator & statements
  topic6: topicGhg, // GHG electricity towers at dusk
  topic5: topicCarbon, // Carbon projects forest sunlight
  topic4: topicAcademy, // Academy learner beside laptop
} as const;
