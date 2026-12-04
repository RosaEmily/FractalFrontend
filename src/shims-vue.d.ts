declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<object, object, unknown>;
  export default component;
}

declare module '@jamescoyle/vue-icon' {
  import type { DefineComponent } from 'vue';
  const SvgIcon: DefineComponent<{
    path: string;
    type?: string;
    size?: string | number;
    viewbox?: string;
    flip?: string;
    rotate?: number;
  }>;
  export default SvgIcon;
}