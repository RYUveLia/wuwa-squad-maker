// 최대 2회 출전이 가능한 순수 힐러 공명자 리스트 (설지, 복링, 벨리나, 파수인, 모니에, 수수, 릴리)
export const DOUBLE_DEPLOYMENT_CHARACTERS = ['baizhi', 'buling', 'verina', 'shorekeeper', 'mornye', 'suisui', 'lily', 'lucielle']

// 상시(비한정) 5성 공명자 (벨리나, 앙코, 카카루, 능양, 감심). 방랑자는 ROVER_IDS로 따로 제외한다.
// 특수 회로의 피로도 초기화 공명자는 이 목록과 방랑자를 뺀 한정 5성만 고를 수 있다.
export const STANDARD_FIVE_STAR_IDS = ['verina', 'encore', 'calcharo', 'lingyang', 'jianxin']

// 방랑자 ID 그룹
export const ROVER_IDS = ['rover-spectro', 'rover-havoc', 'rover-aero', 'rover-electro']

// 속성(Element) 한글 맵핑 정보
export const ELEMENT_KR_MAP: Record<string, string> = {
  'All': '전체',
  'Spectro': '회절',
  'Aero': '기류',
  'Electro': '전도',
  'Fusion': '용융',
  'Glacio': '응결',
  'Havoc': '인멸',
  'Unknown': '미정'
}
