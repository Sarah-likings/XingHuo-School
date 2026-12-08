import type { Config } from 'tailwindcss';

/**
 * 设计令牌集中在 tailwind.config.ts（《技术要求》3.3）：
 * - brand：主色（星火橙）
 * - state-*：订单状态色，与 lib/constants.ts 的 ORDER_STATUS 一一对应
 * - danger / success / warning：语义色
 */
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './features/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fff5f0',
          100: '#ffe6da',
          200: '#ffc7ad',
          300: '#ffa077',
          400: '#ff7845',
          500: '#f25c22',
          600: '#d94710',
          700: '#b3360c',
          800: '#8c2a0d',
          900: '#6f2310',
        },
        ink: {
          900: '#1b1d22',
          800: '#2a2d35',
          700: '#3d424d',
          600: '#565d6b',
          500: '#767e8d',
          400: '#9aa1ad',
          300: '#c3c8d1',
          200: '#e2e5ea',
          100: '#f2f4f7',
        },
        state: {
          open: '#2563eb',
          assigned: '#b45309',
          delivered: '#7c3aed',
          completed: '#15803d',
          cancelled: '#6b7280',
          appealing: '#c2410c',
          refunded: '#b91c1c',
        },
        danger: '#dc2626',
        success: '#15803d',
        warning: '#b45309',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          '"Hiragino Sans GB"',
          'sans-serif',
        ],
      },
      borderRadius: {
        card: '14px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 24, 40, 0.04), 0 8px 24px -12px rgba(16, 24, 40, 0.12)',
        float: '0 8px 32px -8px rgba(16, 24, 40, 0.24)',
      },
      spacing: {
        safe: 'env(safe-area-inset-bottom, 0px)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        'fade-in': 'fade-in 160ms ease-out',
        'slide-up': 'slide-up 200ms ease-out',
        shimmer: 'shimmer 1.4s infinite',
      },
    },
  },
  plugins: [],
};

export default config;
