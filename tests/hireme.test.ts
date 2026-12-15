import { describe, expect, it } from 'vitest';
import {
  calculateClientCommissionPreview,
  formatCurrency,
  JOB_STAGE_META,
  ORDERED_LIFECYCLE_STAGES,
  PLATFORM_PLANS,
  PRICING_MODEL_DETAILS,
  ROLE_HOME_ROUTES,
} from '../src/config/constants';
import { buildProviderShareUrl } from '../src/components/ui/QrCodeGenerator';
import type { PricingModel, UserRole } from '../src/types/hireme';

describe('HIREME™ Deterministic Finance & Commission Math', () => {
  it('computes exact 10%–15% breakdown without floating-point drift', () => {
    const cases: Array<[number, number]> = [
      [100, 0.10],
      [199.99, 0.12],
      [333.33, 0.14],
      [1250.55, 0.15],
      [47.17, 0.11],
    ];

    for (const [gross, rate] of cases) {
      const res = calculateClientCommissionPreview(gross, rate);
      const sum = Math.round((res.commissionAmount + res.netProviderPayout) * 100) / 100;
      expect(sum).toBe(res.grossAmount);
      expect(res.commissionRate).toBeGreaterThanOrEqual(0.10);
      expect(res.commissionRate).toBeLessThanOrEqual(0.15);
    }
  });

  it('clamps out-of-bounds commission rates strictly inside [0.10, 0.15]', () => {
    const low = calculateClientCommissionPreview(500, 0.02);
    expect(low.commissionRate).toBe(0.10);
    expect(low.commissionAmount).toBe(50);
    expect(low.netProviderPayout).toBe(450);

    const high = calculateClientCommissionPreview(500, 0.35);
    expect(high.commissionRate).toBe(0.15);
    expect(high.commissionAmount).toBe(75);
    expect(high.netProviderPayout).toBe(425);
  });

  it('formats USD currency consistently', () => {
    expect(formatCurrency(1250.5)).toBe('$1,250.50');
    expect(formatCurrency(0)).toBe('$0.00');
  });
});

describe('HIREME™ 15-Stage Job Lifecycle & 5 Pricing Models', () => {
  it('defines all 15 sequential lifecycle stages plus CANCELLED and DISPUTED', () => {
    expect(ORDERED_LIFECYCLE_STAGES).toHaveLength(15);
    ORDERED_LIFECYCLE_STAGES.forEach((stage, idx) => {
      expect(JOB_STAGE_META[stage].stepNumber).toBe(idx + 1);
    });
    expect(JOB_STAGE_META.CANCELLED.milestone).toBe('Exception');
    expect(JOB_STAGE_META.DISPUTED.milestone).toBe('Exception');
  });

  it('supports all five approved pricing models', () => {
    const expected: PricingModel[] = [
      'FIXED',
      'HOURLY',
      'DAILY',
      'QUOTATION',
      'NEGOTIATED',
    ];
    expect(Object.keys(PRICING_MODEL_DETAILS).sort()).toEqual(expected.sort());
  });
});

describe('HIREME™ Role Routing, Plans & QR Digital Profile URLs', () => {
  it('maps every role to its dedicated workspace entry route', () => {
    const roles: UserRole[] = [
      'CUSTOMER_HOUSEHOLD',
      'CUSTOMER_BUSINESS',
      'PROVIDER',
      'MODERATOR',
      'ADMIN',
    ];
    for (const r of roles) {
      expect(ROLE_HOME_ROUTES[r]).toMatch(/^\//);
    }
    expect(ROLE_HOME_ROUTES.CUSTOMER_HOUSEHOLD).toBe('/customer/dashboard');
    expect(ROLE_HOME_ROUTES.CUSTOMER_BUSINESS).toBe('/business/dashboard');
    expect(ROLE_HOME_ROUTES.PROVIDER).toBe('/pro-portal/dashboard');
    expect(ROLE_HOME_ROUTES.ADMIN).toBe('/admin/dashboard');
  });

  it('keeps all subscription plan commission rates within 10%–15%', () => {
    for (const plan of PLATFORM_PLANS) {
      expect(plan.commissionRate).toBeGreaterThanOrEqual(0.10);
      expect(plan.commissionRate).toBeLessThanOrEqual(0.15);
    }
  });

  it('builds valid QR profile deep links for GitHub Pages HashRouter', () => {
    const url = buildProviderShareUrl('alex-rivera-plumbing');
    expect(url).toContain('#/pro/alex-rivera-plumbing');
  });
});
