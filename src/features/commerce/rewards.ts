export interface PropertySlotRewardBalance {
  base_limit: number;
  bonus_slots: number;
  effective_limit: number;
  occupied: number;
  remaining: number;
}

export interface VisibilityBoostRewardBalance {
  active: boolean;
  weight: number;
  expires_at: string | null;
  active_grants: number;
}

export interface RewardWallet {
  property_slots: PropertySlotRewardBalance;
  featured_credits: {
    balance: number;
  };
  visibility_boost: VisibilityBoostRewardBalance;
}

export interface PropertyFeatureOffer {
  id: number;
  name: string;
  description: string | null;
  duration_days: number;
  price: string | number;
  is_active: boolean;
  sort_order: number;
  google_play_product_id: string | null;
}

export interface PropertyFeatureOrder {
  id: number;
  property_id: number;
  offer: {
    id?: number;
    name?: string;
    description?: string | null;
    duration_days?: number;
    price?: string | number;
  } | null;
  amount: string | number;
  status: 'pending' | 'approved' | 'rejected' | 'refunded' | string;
  payment_method: string;
  gateway_id: string | null;
  paid_at: string | null;
  applied_at: string | null;
  applied_until: string | null;
  created_at: string | null;
  pix: {
    qr_code: string | null;
    qr_code_base64: string | null;
    ticket_url: string | null;
  };
}

export interface PropertyFeatureHistoryItem {
  id: string;
  source: 'pix_purchase' | 'promotional_credit' | string;
  source_label: string;
  status: string;
  status_label: string;
  order_id: number | null;
  duration_days: number;
  amount: string | number | null;
  offer_name: string | null;
  featured_until: string | null;
  occurred_at: string | null;
  pix: {
    qr_code: string | null;
    qr_code_base64: string | null;
    ticket_url: string | null;
  } | null;
  actions: {
    can_view_payment: boolean;
    can_copy_code: boolean;
    can_open_ticket: boolean;
    can_archive: boolean;
  };
}

export interface PropertyFeatureOffersResponse {
  data: PropertyFeatureOffer[];
}

export interface PropertyFeatureOrderResponse {
  data: PropertyFeatureOrder;
  message?: string;
}

export interface PropertyFeatureHistoryResponse {
  data: PropertyFeatureHistoryItem[];
}
