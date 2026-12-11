/// <reference types="jest" />
/// <reference types="node" />

declare module '*.css';
declare module '*.db' {
  const asset: number;
  export default asset;
}
