export type TravelFeeCity = {
  value: string;
  label: string;
  fee: number | null;
};

export const TRAVEL_FEE_CITIES: readonly TravelFeeCity[] = [
  { value: "taoyuan", label: "桃園市", fee: 0 },
  { value: "taipei", label: "台北市", fee: 1000 },
  { value: "new-taipei", label: "新北市", fee: 1000 },
  { value: "hsinchu-city", label: "新竹市", fee: 1000 },
  { value: "hsinchu-county", label: "新竹縣", fee: 1000 },
  { value: "keelung", label: "基隆市", fee: 1500 },
  { value: "miaoli", label: "苗栗縣", fee: 1500 },
  { value: "taichung", label: "台中市", fee: 2000 },
  { value: "changhua", label: "彰化縣", fee: 2500 },
  { value: "nantou", label: "南投縣", fee: 2500 },
  { value: "yilan", label: "宜蘭縣", fee: 2500 },
  { value: "yunlin", label: "雲林縣", fee: 3000 },
  { value: "chiayi-city", label: "嘉義市", fee: 3500 },
  { value: "chiayi-county", label: "嘉義縣", fee: 3500 },
  { value: "tainan", label: "台南市", fee: 4000 },
  { value: "kaohsiung", label: "高雄市", fee: 4500 },
  { value: "hualien", label: "花蓮縣", fee: 4500 },
  { value: "pingtung", label: "屏東縣", fee: 5000 },
  { value: "taitung", label: "台東縣", fee: 6000 },
  { value: "penghu", label: "澎湖縣", fee: null },
  { value: "kinmen", label: "金門縣", fee: null },
  { value: "lienchiang", label: "連江縣", fee: null },
] as const;

export const TRAVEL_FEE_CITY_OPTIONS = TRAVEL_FEE_CITIES.map((city) => ({
  value: city.value,
  label: city.label,
}));

const CITY_BY_VALUE = Object.fromEntries(
  TRAVEL_FEE_CITIES.map((city) => [city.value, city]),
) as Record<string, TravelFeeCity>;

export function getTravelFeeCity(value: string): TravelFeeCity | undefined {
  return CITY_BY_VALUE[value];
}

export const TRAVEL_FEE_NOTE =
  "所有服務基本價格皆不含車馬費。車馬費依活動縣市自動帶入，同一場活動基本車馬費只計算一次。大型設備運輸及特殊偏遠地區另行評估。";
