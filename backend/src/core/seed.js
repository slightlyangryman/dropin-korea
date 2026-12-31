import { today, addDays } from './util.js';

export const SPORTS = [
  { id: 'pilates',  icon: '🧘‍♀️', color: '#E8735A', en: 'Pilates',   ko: '필라테스' },
  { id: 'yoga',     icon: '🧘',   color: '#2A9D8F', en: 'Yoga',      ko: '요가' },
  { id: 'boxing',   icon: '🥊',   color: '#D62828', en: 'Boxing',    ko: '복싱' },
  { id: 'muaythai', icon: '🦵',   color: '#9D4EDD', en: 'Muay Thai', ko: '무에타이' },
  { id: 'crossfit', icon: '🏋️',   color: '#F4A261', en: 'CrossFit',  ko: '크로스핏' },
  { id: 'gym',      icon: '💪',   color: '#457B9D', en: 'Gym',       ko: '헬스' },
  { id: 'climbing', icon: '🧗',   color: '#6A994E', en: 'Climbing',  ko: '클라이밍' },
  { id: 'dance',    icon: '💃',   color: '#E76F9C', en: 'Dance',     ko: '댄스' }
];

// ⚠ 샘플 데이터 — 실제 업체가 아닙니다.
const S = (id, name, nameKo, sport, city, district, lat, lng, priceKRW, mode, extra = {}) => ({
  id, name, nameKo, sport, city, district, lat, lng, priceKRW, bookingMode: mode,
  durationMin: 60, languages: ['ko', 'en'], amenities: ['shower', 'locker'], status: 'active', sample: true,
  address: `${district}, ${city}`, phone: '', hours: '07:00–22:00',
  description: '', photos: [], social: {}, posts: [], notices: [],
  seller: { bizName: `${nameKo} (샘플)`, owner: '홍길동', brn: '000-00-00000', phone: '02-000-0000', address: `${city} ${district}` },
  ...extra
});

export const SAMPLE_STUDIOS = [
  S('st_seoulflow', 'Seoul Flow Pilates', '서울 플로우 필라테스', 'pilates', 'Seoul', 'Gangnam-gu', 37.4979, 127.0276, 35000, 'instant', { description: 'Small-group reformer classes for all levels. English cueing available.', amenities: ['shower', 'locker', 'towel', 'mat'] }),
  S('st_hongdaeyoga', 'Hongdae Yoga Loft', '홍대 요가 로프트', 'yoga', 'Seoul', 'Mapo-gu', 37.5563, 126.9220, 22000, 'instant', { description: 'Vinyasa & yin classes in a sunlit loft near Hongik Univ. Station.', amenities: ['mat', 'locker'] }),
  S('st_itaewonbox', 'Itaewon Boxing Club', '이태원 복싱클럽', 'boxing', 'Seoul', 'Yongsan-gu', 37.5345, 126.9946, 25000, 'request', { description: 'Classic boxing gym. No online booking system — we reserve for you.', languages: ['ko'], amenities: ['shower', 'gloves'] }),
  S('st_seongsucf', 'Seongsu CrossFit Box', '성수 크로스핏', 'crossfit', 'Seoul', 'Seongdong-gu', 37.5446, 127.0559, 30000, 'instant', { description: 'WOD drop-ins with certified coaches.' }),
  S('st_jamsilclimb', 'Jamsil Climbing Park', '잠실 클라이밍파크', 'climbing', 'Seoul', 'Songpa-gu', 37.5133, 127.1001, 28000, 'instant', { description: 'Bouldering day pass incl. shoe rental.', amenities: ['shower', 'locker', 'rental'] }),
  S('st_myeongdonghot', 'Myeongdong Hot Yoga', '명동 핫요가', 'yoga', 'Seoul', 'Jung-gu', 37.5636, 126.9850, 25000, 'instant', { description: 'Heated yoga in central Seoul.', amenities: ['shower', 'towel', 'mat'] }),
  S('st_sinchonmt', 'Sinchon Muay Thai', '신촌 무에타이', 'muaythai', 'Seoul', 'Seodaemun-gu', 37.5551, 126.9368, 25000, 'request', { description: 'Muay Thai fundamentals. Booking handled by our concierge.', languages: ['ko'] }),
  S('st_yeouidoref', 'Yeouido Reformer Studio', '여의도 리포머 스튜디오', 'pilates', 'Seoul', 'Yeongdeungpo-gu', 37.5219, 126.9245, 40000, 'instant', { description: 'Private-feel reformer sessions (max 4).' }),
  S('st_hanokyoga', 'Jongno Hanok Yoga', '종로 한옥요가', 'yoga', 'Seoul', 'Jongno-gu', 37.5826, 126.9830, 30000, 'request', { description: 'Yoga in a traditional hanok house.', languages: ['ko', 'en', 'ja'] }),
  S('st_gangnamgym', 'Gangnam 24 Gym', '강남 24 헬스', 'gym', 'Seoul', 'Gangnam-gu', 37.5000, 127.0364, 15000, 'instant', { description: 'Day pass, open 24h.', hours: '24h', durationMin: 0 }),
  S('st_haeundae', 'Haeundae Beach Yoga', '해운대 비치요가', 'yoga', 'Busan', 'Haeundae-gu', 35.1587, 129.1604, 20000, 'instant', { description: 'Sunrise yoga by the beach (weather permitting).' }),
  S('st_seomyeonbox', 'Seomyeon Boxing Gym', '서면 복싱짐', 'boxing', 'Busan', 'Busanjin-gu', 35.1577, 129.0596, 20000, 'request', { description: 'Local boxing gym — reserve via our team.', languages: ['ko'] }),
  S('st_jejupilates', 'Jeju Ocean Pilates', '제주 오션 필라테스', 'pilates', 'Jeju', 'Jeju-si', 33.4996, 126.5312, 35000, 'instant', { description: 'Ocean-view pilates studio.' }),
  S('st_hapjeongdance', 'Hapjeong K-Pop Dance', '합정 K-POP 댄스', 'dance', 'Seoul', 'Mapo-gu', 37.5496, 126.9139, 25000, 'instant', { description: 'Learn a K-pop choreography in one class.', durationMin: 90 })
];

const TIMES = [['07:00', '10:00', '19:00'], ['09:00', '12:30', '20:00'], ['06:30', '18:30', '21:00'], ['11:00', '15:00', '19:30']];

export function buildSlots(studios, days = 7) {
  const slots = []; const start = today();
  studios.filter((s) => s.bookingMode === 'instant').forEach((s, i) => {
    for (let d = 0; d < days; d++) {
      for (const time of TIMES[i % TIMES.length]) {
        slots.push({ id: `sl_${s.id.slice(3)}_${d}_${time.replace(':', '')}`, studioId: s.id, date: addDays(start, d), time, capacity: 6 + (i % 3) * 2, title: '', priceKRW: null });
      }
    }
  });
  return slots;
}

export function seedData(cfg) {
  const users = [
    { id: 'us_admin', email: 'admin@example.com', name: 'Demo Admin', role: 'admin', provider: 'dev' },
    { id: 'us_partner', email: 'partner@example.com', name: 'Demo Partner', role: 'partner', provider: 'dev' },
    { id: 'us_guest', email: 'traveler@example.com', name: 'Demo Traveler', role: 'customer', provider: 'dev', country: 'US' }
  ].map((u) => ({ ...u, createdAt: new Date().toISOString() }));
  return {
    meta: { version: 2, seededAt: new Date().toISOString(), sample: true },
    sports: SPORTS,
    studios: SAMPLE_STUDIOS,
    slots: buildSlots(SAMPLE_STUDIOS),
    users,
    grants: [{ id: 'gr_demo', userId: 'us_partner', studioId: 'st_seoulflow', scopes: ['studio.profile', 'studio.pricing', 'studio.media', 'studio.schedule', 'studio.notices', 'bookings.manage', 'settlement.view'], grantedBy: 'us_admin', createdAt: new Date().toISOString() }],
    bookings: [], applications: [], settlements: [],
    notices: [{ id: 'nt_welcome', title: { en: 'Pilot service notice', ko: '시범 서비스 안내' }, body: { en: 'This is a pilot. Studio listings are sample data and payments run in test mode.', ko: '시범 운영 중입니다. 업체 정보는 샘플이며 결제는 테스트 모드로 동작합니다.' }, pinned: true, createdAt: new Date().toISOString() }]
  };
}

export function ensureSeed(db, cfg) {
  if (db.empty) { db.reset(seedData(cfg)); console.log('  ✓ 샘플 데이터 생성 (data/db.json)'); }
}
