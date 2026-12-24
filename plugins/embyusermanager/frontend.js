// Generated from tools/embyusermanager. See README.md for attribution.
const { inject, ref, reactive, onMounted, resolveComponent, openBlock, createElementBlock, createElementVNode, createVNode, unref, withCtx, createTextVNode, toDisplayString, createCommentVNode, Fragment, createBlock, nextTick, defineComponent, computed, watch, normalizeClass, renderList, mergeProps } = globalThis.__CINECIRCUIT_PLUGIN_VUE_RUNTIME__;
var mdiAccountCancelOutline = "M10 4A4 4 0 0 0 6 8A4 4 0 0 0 10 12A4 4 0 0 0 14 8A4 4 0 0 0 10 4M10 6A2 2 0 0 1 12 8A2 2 0 0 1 10 10A2 2 0 0 1 8 8A2 2 0 0 1 10 6M10 13C7.33 13 2 14.33 2 17V20H11.5A6.5 6.5 0 0 1 11.03 18.1H3.9V17C3.9 16.36 7.03 14.9 10 14.9C10.5 14.9 11 14.95 11.5 15.03A6.5 6.5 0 0 1 12.55 13.29C11.61 13.1 10.71 13 10 13M17.5 13C15 13 13 15 13 17.5C13 20 15 22 17.5 22C20 22 22 20 22 17.5C22 15 20 13 17.5 13M17.5 14.5C19.16 14.5 20.5 15.84 20.5 17.5C20.5 18.06 20.35 18.58 20.08 19L16 14.92C16.42 14.65 16.94 14.5 17.5 14.5M14.92 16L19 20.08C18.58 20.35 18.06 20.5 17.5 20.5C15.84 20.5 14.5 19.16 14.5 17.5C14.5 16.94 14.65 16.42 14.92 16Z";
var mdiAccountCheckOutline = "M21.1,12.5L22.5,13.91L15.97,20.5L12.5,17L13.9,15.59L15.97,17.67L21.1,12.5M11,4A4,4 0 0,1 15,8A4,4 0 0,1 11,12A4,4 0 0,1 7,8A4,4 0 0,1 11,4M11,6A2,2 0 0,0 9,8A2,2 0 0,0 11,10A2,2 0 0,0 13,8A2,2 0 0,0 11,6M11,13C11.68,13 12.5,13.09 13.41,13.26L11.74,14.93L11,14.9C8.03,14.9 4.9,16.36 4.9,17V18.1H11.1L13,20H3V17C3,14.34 8.33,13 11,13Z";
var mdiAccountCogOutline = "M10 4A4 4 0 0 0 6 8A4 4 0 0 0 10 12A4 4 0 0 0 14 8A4 4 0 0 0 10 4M10 6A2 2 0 0 1 12 8A2 2 0 0 1 10 10A2 2 0 0 1 8 8A2 2 0 0 1 10 6M17 12C16.84 12 16.76 12.08 16.76 12.24L16.5 13.5C16.28 13.68 15.96 13.84 15.72 14L14.44 13.5C14.36 13.5 14.2 13.5 14.12 13.6L13.16 15.36C13.08 15.44 13.08 15.6 13.24 15.68L14.28 16.5V17.5L13.24 18.32C13.16 18.4 13.08 18.56 13.16 18.64L14.12 20.4C14.2 20.5 14.36 20.5 14.44 20.5L15.72 20C15.96 20.16 16.28 20.32 16.5 20.5L16.76 21.76C16.76 21.92 16.84 22 17 22H19C19.08 22 19.24 21.92 19.24 21.76L19.4 20.5C19.72 20.32 20.04 20.16 20.28 20L21.5 20.5C21.64 20.5 21.8 20.5 21.8 20.4L22.84 18.64C22.92 18.56 22.84 18.4 22.76 18.32L21.72 17.5V16.5L22.76 15.68C22.84 15.6 22.92 15.44 22.84 15.36L21.8 13.6C21.8 13.5 21.64 13.5 21.5 13.5L20.28 14C20.04 13.84 19.72 13.68 19.4 13.5L19.24 12.24C19.24 12.08 19.08 12 19 12H17M10 13C7.33 13 2 14.33 2 17V20H11.67C11.39 19.41 11.19 18.77 11.09 18.1H3.9V17C3.9 16.36 7.03 14.9 10 14.9C10.43 14.9 10.87 14.94 11.3 15C11.5 14.36 11.77 13.76 12.12 13.21C11.34 13.08 10.6 13 10 13M18.04 15.5C18.84 15.5 19.5 16.16 19.5 17.04C19.5 17.84 18.84 18.5 18.04 18.5C17.16 18.5 16.5 17.84 16.5 17.04C16.5 16.16 17.16 15.5 18.04 15.5Z";
var mdiAccountEditOutline = "M2 17V20H10V18.11H3.9V17C3.9 16.36 7.03 14.9 10 14.9C10.96 14.91 11.91 15.04 12.83 15.28L14.35 13.76C12.95 13.29 11.5 13.03 10 13C7.33 13 2 14.33 2 17M10 4C7.79 4 6 5.79 6 8S7.79 12 10 12 14 10.21 14 8 12.21 4 10 4M10 10C8.9 10 8 9.11 8 8S8.9 6 10 6 12 6.9 12 8 11.11 10 10 10M21.7 13.35L20.7 14.35L18.65 12.35L19.65 11.35C19.86 11.14 20.21 11.14 20.42 11.35L21.7 12.63C21.91 12.84 21.91 13.19 21.7 13.4M12 18.94L18.06 12.88L20.11 14.88L14.11 20.95H12V18.94";
var mdiAccountGroupOutline = "M12,5A3.5,3.5 0 0,0 8.5,8.5A3.5,3.5 0 0,0 12,12A3.5,3.5 0 0,0 15.5,8.5A3.5,3.5 0 0,0 12,5M12,7A1.5,1.5 0 0,1 13.5,8.5A1.5,1.5 0 0,1 12,10A1.5,1.5 0 0,1 10.5,8.5A1.5,1.5 0 0,1 12,7M5.5,8A2.5,2.5 0 0,0 3,10.5C3,11.44 3.53,12.25 4.29,12.68C4.65,12.88 5.06,13 5.5,13C5.94,13 6.35,12.88 6.71,12.68C7.08,12.47 7.39,12.17 7.62,11.81C6.89,10.86 6.5,9.7 6.5,8.5C6.5,8.41 6.5,8.31 6.5,8.22C6.2,8.08 5.86,8 5.5,8M18.5,8C18.14,8 17.8,8.08 17.5,8.22C17.5,8.31 17.5,8.41 17.5,8.5C17.5,9.7 17.11,10.86 16.38,11.81C16.5,12 16.63,12.15 16.78,12.3C16.94,12.45 17.1,12.58 17.29,12.68C17.65,12.88 18.06,13 18.5,13C18.94,13 19.35,12.88 19.71,12.68C20.47,12.25 21,11.44 21,10.5A2.5,2.5 0 0,0 18.5,8M12,14C9.66,14 5,15.17 5,17.5V19H19V17.5C19,15.17 14.34,14 12,14M4.71,14.55C2.78,14.78 0,15.76 0,17.5V19H3V17.07C3,16.06 3.69,15.22 4.71,14.55M19.29,14.55C20.31,15.22 21,16.06 21,17.07V19H24V17.5C24,15.76 21.22,14.78 19.29,14.55M12,16C13.53,16 15.24,16.5 16.23,17H7.77C8.76,16.5 10.47,16 12,16Z";
var mdiAccountMultipleOutline = "M13.07 10.41A5 5 0 0 0 13.07 4.59A3.39 3.39 0 0 1 15 4A3.5 3.5 0 0 1 15 11A3.39 3.39 0 0 1 13.07 10.41M5.5 7.5A3.5 3.5 0 1 1 9 11A3.5 3.5 0 0 1 5.5 7.5M7.5 7.5A1.5 1.5 0 1 0 9 6A1.5 1.5 0 0 0 7.5 7.5M16 17V19H2V17S2 13 9 13 16 17 16 17M14 17C13.86 16.22 12.67 15 9 15S4.07 16.31 4 17M15.95 13A5.32 5.32 0 0 1 18 17V19H22V17S22 13.37 15.94 13Z";
var mdiAccountOutline = "M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,6A2,2 0 0,0 10,8A2,2 0 0,0 12,10A2,2 0 0,0 14,8A2,2 0 0,0 12,6M12,13C14.67,13 20,14.33 20,17V20H4V17C4,14.33 9.33,13 12,13M12,14.9C9.03,14.9 5.9,16.36 5.9,17V18.1H18.1V17C18.1,16.36 14.97,14.9 12,14.9Z";
var mdiAccountPlusOutline = "M15,4A4,4 0 0,0 11,8A4,4 0 0,0 15,12A4,4 0 0,0 19,8A4,4 0 0,0 15,4M15,5.9C16.16,5.9 17.1,6.84 17.1,8C17.1,9.16 16.16,10.1 15,10.1A2.1,2.1 0 0,1 12.9,8A2.1,2.1 0 0,1 15,5.9M4,7V10H1V12H4V15H6V12H9V10H6V7H4M15,13C12.33,13 7,14.33 7,17V20H23V17C23,14.33 17.67,13 15,13M15,14.9C17.97,14.9 21.1,16.36 21.1,17V18.1H8.9V17C8.9,16.36 12,14.9 15,14.9Z";
var mdiAccountSearchOutline = "M10,13C9.65,13.59 9.36,14.24 9.19,14.93C6.5,15.16 3.9,16.42 3.9,17V18.1H9.2C9.37,18.78 9.65,19.42 10,20H2V17C2,14.34 7.33,13 10,13M10,4A4,4 0 0,1 14,8C14,8.91 13.69,9.75 13.18,10.43C12.32,10.75 11.55,11.26 10.91,11.9L10,12A4,4 0 0,1 6,8A4,4 0 0,1 10,4M10,5.9A2.1,2.1 0 0,0 7.9,8A2.1,2.1 0 0,0 10,10.1A2.1,2.1 0 0,0 12.1,8A2.1,2.1 0 0,0 10,5.9M15.5,12C18,12 20,14 20,16.5C20,17.38 19.75,18.21 19.31,18.9L22.39,22L21,23.39L17.88,20.32C17.19,20.75 16.37,21 15.5,21C13,21 11,19 11,16.5C11,14 13,12 15.5,12M15.5,14A2.5,2.5 0 0,0 13,16.5A2.5,2.5 0 0,0 15.5,19A2.5,2.5 0 0,0 18,16.5A2.5,2.5 0 0,0 15.5,14Z";
var mdiAlertCircleOutline = "M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z";
var mdiBellCheck = "M17.75 21.16L15 18.16L16.16 17L17.75 18.59L21.34 15L22.5 16.41L17.75 21.16M3 20V19L5 17V11C5 7.9 7.03 5.18 10 4.29V4C10 2.9 10.9 2 12 2C13.11 2 14 2.9 14 4V4.29C16.97 5.18 19 7.9 19 11V12.08L18 12C14.69 12 12 14.69 12 18C12 18.7 12.12 19.37 12.34 20H3M12 23C10.9 23 10 22.11 10 21H12.8C13.04 21.41 13.33 21.79 13.65 22.13C13.29 22.66 12.69 23 12 23Z";
var mdiBellSleepOutline = "M10,21H14A2,2 0 0,1 12,23A2,2 0 0,1 10,21M21,19V20H3V19L5,17V11C5,7.9 7.03,5.17 10,4.29C10,4.19 10,4.1 10,4A2,2 0 0,1 12,2A2,2 0 0,1 14,4C14,4.1 14,4.19 14,4.29C16.97,5.17 19,7.9 19,11V17L21,19M17,11A5,5 0 0,0 12,6A5,5 0 0,0 7,11V18H17V11M9,9V11H12.24L9,13.7V16H15V14H11.76L15,11.3V9H9Z";
var mdiBookmarkMultipleOutline = "M9,1H19A2,2 0 0,1 21,3V19L19,18.13V3H7A2,2 0 0,1 9,1M15,20V7H5V20L10,17.82L15,20M15,5C16.11,5 17,5.9 17,7V23L10,20L3,23V7A2,2 0 0,1 5,5H15Z";
var mdiBroom = "M19.36,2.72L20.78,4.14L15.06,9.85C16.13,11.39 16.28,13.24 15.38,14.44L9.06,8.12C10.26,7.22 12.11,7.37 13.65,8.44L19.36,2.72M5.93,17.57C3.92,15.56 2.69,13.16 2.35,10.92L7.23,8.83L14.67,16.27L12.58,21.15C10.34,20.81 7.94,19.58 5.93,17.57Z";
var mdiCheckAll = "M0.41,13.41L6,19L7.41,17.58L1.83,12M22.24,5.58L11.66,16.17L7.5,12L6.07,13.41L11.66,19L23.66,7M18,7L16.59,5.58L10.24,11.93L11.66,13.34L18,7Z";
var mdiCheckCircleOutline = "M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z";
var mdiCheckDecagramOutline = "M23 12L20.6 9.2L20.9 5.5L17.3 4.7L15.4 1.5L12 3L8.6 1.5L6.7 4.7L3.1 5.5L3.4 9.2L1 12L3.4 14.8L3.1 18.5L6.7 19.3L8.6 22.5L12 21L15.4 22.5L17.3 19.3L20.9 18.5L20.6 14.8L23 12M18.7 16.9L16 17.5L14.6 19.9L12 18.8L9.4 19.9L8 17.5L5.3 16.9L5.5 14.1L3.7 12L5.5 9.9L5.3 7.1L8 6.5L9.4 4.1L12 5.2L14.6 4.1L16 6.5L18.7 7.1L18.5 9.9L20.3 12L18.5 14.1L18.7 16.9M16.6 7.6L18 9L10 17L6 13L7.4 11.6L10 14.2L16.6 7.6Z";
var mdiChevronRight = "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z";
var mdiClipboardClockOutline = "M21 11.11V5C21 3.9 20.11 3 19 3H14.82C14.4 1.84 13.3 1 12 1S9.6 1.84 9.18 3H5C3.9 3 3 3.9 3 5V19C3 20.11 3.9 21 5 21H11.11C12.37 22.24 14.09 23 16 23C19.87 23 23 19.87 23 16C23 14.09 22.24 12.37 21 11.11M12 3C12.55 3 13 3.45 13 4S12.55 5 12 5 11 4.55 11 4 11.45 3 12 3M5 19V5H7V7H17V5H19V9.68C18.09 9.25 17.08 9 16 9C12.13 9 9 12.13 9 16C9 17.08 9.25 18.09 9.68 19H5M16 21C13.24 21 11 18.76 11 16S13.24 11 16 11 21 13.24 21 16 18.76 21 16 21M16.5 16.25L19.36 17.94L18.61 19.16L15 17V12H16.5V16.25Z";
var mdiClipboardListOutline = "M19 3H14.82C14.4 1.84 13.3 1 12 1S9.6 1.84 9.18 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M12 3C12.55 3 13 3.45 13 4S12.55 5 12 5 11 4.55 11 4 11.45 3 12 3M7 7H17V5H19V19H5V5H7V7M12 17V15H17V17H12M12 11V9H17V11H12M8 12V9H7V8H9V12H8M9.25 14C9.66 14 10 14.34 10 14.75C10 14.95 9.92 15.14 9.79 15.27L8.12 17H10V18H7V17.08L9 15H7V14H9.25";
var mdiClipboardSearchOutline = "M11.03 19H5V5H7V7H17V5H19V9.5C19.72 9.8 20.4 10.24 21 10.82V5C21 3.9 20.11 3 19 3H14.82C14.4 1.84 13.3 1 12 1S9.6 1.84 9.18 3H5C3.9 3 3 3.9 3 5V19C3 20.11 3.9 21 5 21H13.06C12.65 20.74 12.26 20.45 11.9 20.1C11.57 19.76 11.27 19.39 11.03 19M12 3C12.55 3 13 3.45 13 4S12.55 5 12 5 11 4.55 11 4 11.45 3 12 3M20.31 17.9C20.75 17.21 21 16.38 21 15.5C21 13 19 11 16.5 11S12 13 12 15.5 14 20 16.5 20C17.37 20 18.19 19.75 18.88 19.32L22 22.39L23.39 21L20.31 17.9M16.5 18C15.12 18 14 16.88 14 15.5S15.12 13 16.5 13 19 14.12 19 15.5 17.88 18 16.5 18Z";
var mdiClockOutline = "M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z";
var mdiClose = "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";
var mdiCloseCircleOutline = "M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2C6.47,2 2,6.47 2,12C2,17.53 6.47,22 12,22C17.53,22 22,17.53 22,12C22,6.47 17.53,2 12,2M14.59,8L12,10.59L9.41,8L8,9.41L10.59,12L8,14.59L9.41,16L12,13.41L14.59,16L16,14.59L13.41,12L16,9.41L14.59,8Z";
var mdiContentCopy = "M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z";
var mdiCrownOutline = "M12 8L15 13.2L18 10.5L17.3 14H6.7L6 10.5L9 13.2L12 8M12 4L8.5 10L3 5L5 16H19L21 5L15.5 10L12 4M19 18H5V19C5 19.6 5.4 20 6 20H18C18.6 20 19 19.6 19 19V18Z";
var mdiDatabaseEyeOutline = "M9.1 19.7L8.8 19L9 18.6C7.1 18.1 6 17.3 6 17V14.8C7.3 15.4 8.8 15.8 10.6 16C11.3 15.2 12.2 14.5 13.1 14H12C9.6 14 7.3 13.4 6 12.5V9.6C7.5 10.4 9.6 11 12 11S16.5 10.5 18 9.6V12.4C17.7 12.6 17.4 12.8 17 13C18 13 19 13.2 20 13.6V7C20 4.8 16.4 3 12 3S4 4.8 4 7V17C4 18.8 6.4 20.3 9.7 20.8C9.5 20.5 9.3 20.1 9.1 19.7M12 5C15.9 5 18 6.5 18 7S15.9 9 12 9 6 7.5 6 7 8.1 5 12 5M17 18C17.6 18 18 18.4 18 19S17.6 20 17 20 16 19.6 16 19 16.4 18 17 18M17 15C14.3 15 11.9 16.7 11 19C11.9 21.3 14.3 23 17 23S22.1 21.3 23 19C22.1 16.7 19.7 15 17 15M17 21.5C15.6 21.5 14.5 20.4 14.5 19S15.6 16.5 17 16.5 19.5 17.6 19.5 19 18.4 21.5 17 21.5Z";
var mdiDeleteOutline = "M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19M8,9H16V19H8V9M15.5,4L14.5,3H9.5L8.5,4H5V6H19V4H15.5Z";
var mdiDotsHorizontal = "M16,12A2,2 0 0,1 18,10A2,2 0 0,1 20,12A2,2 0 0,1 18,14A2,2 0 0,1 16,12M10,12A2,2 0 0,1 12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12M4,12A2,2 0 0,1 6,10A2,2 0 0,1 8,12A2,2 0 0,1 6,14A2,2 0 0,1 4,12Z";
var mdiEyeOffOutline = "M2,5.27L3.28,4L20,20.72L18.73,22L15.65,18.92C14.5,19.3 13.28,19.5 12,19.5C7,19.5 2.73,16.39 1,12C1.69,10.24 2.79,8.69 4.19,7.46L2,5.27M12,9A3,3 0 0,1 15,12C15,12.35 14.94,12.69 14.83,13L11,9.17C11.31,9.06 11.65,9 12,9M12,4.5C17,4.5 21.27,7.61 23,12C22.18,14.08 20.79,15.88 19,17.19L17.58,15.76C18.94,14.82 20.06,13.54 20.82,12C19.17,8.64 15.76,6.5 12,6.5C10.91,6.5 9.84,6.68 8.84,7L7.3,5.47C8.74,4.85 10.33,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C12.69,17.5 13.37,17.43 14,17.29L11.72,15C10.29,14.85 9.15,13.71 9,12.28L5.6,8.87C4.61,9.72 3.78,10.78 3.18,12Z";
var mdiEyeOutline = "M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C21.27,16.39 17,19.5 12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C15.76,17.5 19.17,15.36 20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12Z";
var mdiFormatListBulleted = "M7,5H21V7H7V5M7,13V11H21V13H7M4,4.5A1.5,1.5 0 0,1 5.5,6A1.5,1.5 0 0,1 4,7.5A1.5,1.5 0 0,1 2.5,6A1.5,1.5 0 0,1 4,4.5M4,10.5A1.5,1.5 0 0,1 5.5,12A1.5,1.5 0 0,1 4,13.5A1.5,1.5 0 0,1 2.5,12A1.5,1.5 0 0,1 4,10.5M7,19V17H21V19H7M4,16.5A1.5,1.5 0 0,1 5.5,18A1.5,1.5 0 0,1 4,19.5A1.5,1.5 0 0,1 2.5,18A1.5,1.5 0 0,1 4,16.5Z";
var mdiKeyOutline = "M21 18H15V15H13.3C12.2 17.4 9.7 19 7 19C3.1 19 0 15.9 0 12S3.1 5 7 5C9.7 5 12.2 6.6 13.3 9H24V15H21V18M17 16H19V13H22V11H11.9L11.7 10.3C11 8.3 9.1 7 7 7C4.2 7 2 9.2 2 12S4.2 17 7 17C9.1 17 11 15.7 11.7 13.7L11.9 13H17V16M7 15C5.3 15 4 13.7 4 12S5.3 9 7 9 10 10.3 10 12 8.7 15 7 15M7 11C6.4 11 6 11.4 6 12S6.4 13 7 13 8 12.6 8 12 7.6 11 7 11Z";
var mdiMagnify = "M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z";
var mdiMovieOpenOutline = "M20.84 2.18L16.91 2.96L19.65 6.5L21.62 6.1L20.84 2.18M13.97 3.54L12 3.93L14.75 7.46L16.71 7.07L13.97 3.54M9.07 4.5L7.1 4.91L9.85 8.44L11.81 8.05L9.07 4.5M4.16 5.5L3.18 5.69C2.1 5.9 1.39 6.96 1.61 8.04L2 10L6.9 9.03L4.16 5.5M20 12V20H4V12H20M22 10H2V20C2 21.11 2.9 22 4 22H20C21.11 22 22 21.11 22 20V10Z";
var mdiPlaylistCheck = "M14 10H3V12H14V10M14 6H3V8H14V6M3 16H10V14H3V16M21.5 11.5L23 13L16 20L11.5 15.5L13 14L16 17L21.5 11.5Z";
var mdiPlaylistStar = "M17 19.1L19.5 20.6L18.8 17.8L21 15.9L18.1 15.7L17 13L15.9 15.6L13 15.9L15.2 17.8L14.5 20.6L17 19.1M3 14H11V16H3V14M3 6H15V8H3V6M3 10H15V12H3V10Z";
var mdiRefresh = "M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z";
var mdiServerOutline = "M2 4.6V9.4C2 10.3 2.5 11 3.2 11H20.9C21.5 11 22.1 10.3 22.1 9.4V4.6C22 3.7 21.5 3 20.8 3H3.2C2.5 3 2 3.7 2 4.6M10 8V6H9V8H10M5 8H7V6H5V8M20 9H4V5H20V9M2 14.6V19.4C2 20.3 2.5 21 3.2 21H20.9C21.5 21 22.1 20.3 22.1 19.4V14.6C22.1 13.7 21.6 13 20.9 13H3.2C2.5 13 2 13.7 2 14.6M10 18V16H9V18H10M5 18H7V16H5V18M20 19H4V15H20V19Z";
var mdiShieldCheckOutline = "M21,11C21,16.55 17.16,21.74 12,23C6.84,21.74 3,16.55 3,11V5L12,1L21,5V11M12,21C15.75,20 19,15.54 19,11.22V6.3L12,3.18L5,6.3V11.22C5,15.54 8.25,20 12,21M10,17L6,13L7.41,11.59L10,14.17L16.59,7.58L18,9";
var mdiShieldLockOutline = "M21,11C21,16.55 17.16,21.74 12,23C6.84,21.74 3,16.55 3,11V5L12,1L21,5V11M12,21C15.75,20 19,15.54 19,11.22V6.3L12,3.18L5,6.3V11.22C5,15.54 8.25,20 12,21M14.8,11V9.5C14.8,8.1 13.4,7 12,7C10.6,7 9.2,8.1 9.2,9.5V11C8.6,11 8,11.6 8,12.2V15.7C8,16.4 8.6,17 9.2,17H14.7C15.4,17 16,16.4 16,15.8V12.3C16,11.6 15.4,11 14.8,11M13.5,11H10.5V9.5C10.5,8.7 11.2,8.2 12,8.2C12.8,8.2 13.5,8.7 13.5,9.5V11Z";
var mdiShieldOffOutline = "M1,4.27L3,6.27V11C3,16.55 6.84,21.74 12,23C13.87,22.54 15.57,21.56 16.97,20.24L19.23,22.5L20.5,21.22L2.28,3L1,4.27M12,21C8.25,20 5,15.54 5,11.22V8.27L15.59,18.86C14.53,19.89 13.3,20.65 12,21M21,5V11C21,13.28 20.35,15.5 19.23,17.4L17.77,15.95C18.54,14.5 19,12.84 19,11.22V6.3L12,3.18L7.16,5.34L5.65,3.82L12,1L21,5Z";
var mdiStar = "M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z";
var mdiTelevision = "M21,17H3V5H21M21,3H3A2,2 0 0,0 1,5V17A2,2 0 0,0 3,19H8V21H16V19H21A2,2 0 0,0 23,17V5A2,2 0 0,0 21,3Z";
var mdiTrayArrowDown = "M2 12H4V17H20V12H22V17C22 18.11 21.11 19 20 19H4C2.9 19 2 18.11 2 17V12M12 15L17.55 9.54L16.13 8.13L13 11.25V2H11V11.25L7.88 8.13L6.46 9.55L12 15Z";
const segments = [
  ["allowed", "准入通过", "#28bf9f"],
  ["blocked", "准入拦截", "#f3a647"],
  ["disabled", "已禁用", "#8a96ac"]
];
function installDashboard(sdk, pluginId2, api, statistics) {
  const { h, ref: ref2, defineComponent: defineComponent2, onMounted: onMounted2, resolveComponent: resolveComponent2 } = sdk.vue;
  const enabled = ref2(false);
  let revision = 0;
  const apply = (value) => {
    revision++;
    enabled.value = value === true;
  };
  api.get("widget_status").then((res) => {
    if (!revision && (res == null ? void 0 : res.success)) apply(res.data.enabled);
  }).catch(() => {
  });
  const icon = (path, size = 16) => h("svg", {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    fill: "currentColor",
    "aria-hidden": "true"
  }, [h("path", { d: path })]);
  const button = (cls, label, click, children, extra = {}) => h("button", {
    type: "button",
    class: cls,
    "aria-label": label,
    onClick: click,
    ...extra
  }, children);
  const component = defineComponent2({
    name: "EmbyDashboard",
    inheritAttrs: false,
    setup() {
      const dialog = resolveComponent2("VDialog");
      const card = resolveComponent2("VCard");
      const content = resolveComponent2("VCardText");
      const summary = ref2(null);
      const loading = ref2(false);
      const error = ref2(false);
      const target = ref2("");
      const open = (key) => {
        target.value = key;
      };
      const refresh = async () => {
        if (loading.value || !enabled.value) return;
        loading.value = true;
        error.value = false;
        try {
          const result = await api.get("dashboard");
          if (!(result == null ? void 0 : result.success) || !result.data) throw Error();
          summary.value = result.data;
        } catch {
          error.value = true;
        } finally {
          loading.value = false;
        }
      };
      onMounted2(refresh);
      const close = () => {
        if (!target.value) return;
        target.value = "";
        refresh();
      };
      function ring(data) {
        let offset = 0;
        const circles = [];
        const gap = segments.filter(([key]) => data[key] > 0).length > 1 ? 1.25 : 0;
        for (const [key, , color] of segments) {
          if (!data[key]) continue;
          const portion = 100 * data[key] / data.total;
          const length = portion - Math.min(gap, portion * 0.2);
          circles.push(h("circle", {
            key,
            cx: 50,
            cy: 50,
            r: 44,
            pathLength: 100,
            stroke: color,
            "stroke-dasharray": length + " " + (100 - length),
            "stroke-dashoffset": -offset
          }));
          offset += portion;
        }
        return button("eum-ring", "查看全部用户 " + data.total, () => open("users"), [
          h("svg", { viewBox: "0 0 100 100", fill: "none", "stroke-width": 8, "aria-hidden": "true" }, [
            h("circle", { cx: 50, cy: 50, r: 44, stroke: "var(--eum-track)" }),
            ...circles
          ]),
          h("strong", { style: { fontSize: data.total > 999 ? "17px" : "25px" } }, String(data.total)),
          h("span", {}, "全部用户")
        ]);
      }
      function metric(data, key, label, path, tab) {
        const children = [icon(path), h("span", {}, label), h("strong", {}, String(data[key]))];
        if (!tab) return h("div", { class: "eum-metric" }, children);
        return button(
          "eum-metric" + (key === "pending" && data[key] ? " eum-attention" : ""),
          label + " " + data[key],
          () => open(tab),
          children
        );
      }
      function details() {
        return h(dialog, {
          modelValue: true,
          width: "min(1160px, 96vw)",
          scrollable: true,
          "onUpdate:modelValue": (value) => {
            if (!value) close();
          }
        }, () => h(card, { class: "eum-details" }, () => [
          h("header", { class: "eum-details-head" }, [
            h("strong", {}, "Emby 用户管理 · 数据统计"),
            button("eum-icon-button", "关闭数据统计", close, [icon(mdiClose, 19)])
          ]),
          h(content, {}, () => h(statistics, { navKey: target.value }))
        ]));
      }
      return () => {
        const data = summary.value;
        const warn = error.value || data && (!data.servers || data.available < data.servers);
        const status = error.value ? data ? "刷新失败 · 上次数据" : "加载失败" : !data ? "加载中" : !data.servers ? "未配置实例" : data.available < data.servers ? "仅读取 " + data.available + "/" + data.servers + " 实例" : data.available + " 个实例已连接";
        const compact = error.value ? "刷新失败" : !data ? "加载中" : !data.servers ? "未配置" : data.available + "/" + data.servers + " 在线";
        return h("article", { class: "eum-dashboard dw2-root", "aria-label": "Emby 用户管理", "aria-busy": loading.value }, [
          h("header", { class: "eum-head" }, [
            h("span", { class: "eum-mark" }, [icon(mdiAccountGroupOutline, 18)]),
            h("strong", {}, "Emby 用户管理"),
            h("span", { class: "eum-status" + (warn ? " eum-warn" : ""), role: "status", title: status }, [
              h("span", { class: "eum-status-full" }, status),
              h("span", { class: "eum-status-compact" }, compact)
            ]),
            button("eum-icon-button", "刷新用户统计", refresh, [icon(mdiRefresh, 17)], { disabled: loading.value })
          ]),
          ...data ? [
            h("div", { class: "eum-breakdown" }, [
              ring(data),
              h("div", { class: "eum-legend" }, segments.map(
                ([key, label, color]) => button("eum-row", label + " " + data[key], () => open(key), [
                  h("i", { style: { background: color } }),
                  h("span", {}, label),
                  h("strong", {}, String(data[key])),
                  icon(mdiChevronRight, 14)
                ], { key })
              ))
            ]),
            h("div", { class: "eum-metrics" }, [
              metric(data, "registered", "已关联 CC", mdiAccountCheckOutline, "registered"),
              metric(data, "subscriptions", "订阅", mdiBookmarkMultipleOutline),
              metric(data, "pending", "待审批", mdiClipboardClockOutline, "approvals")
            ])
          ] : [h("div", { class: "eum-empty" }, error.value ? [button("eum-retry", "重试", refresh, "重新加载统计")] : "正在读取用户统计…")],
          target.value ? details() : null
        ]);
      };
    }
  });
  sdk.registerContribution({
    pluginId: pluginId2,
    slot: "dashboard.widget",
    key: "embyusermanager-dashboard-widget",
    order: 40,
    when: () => enabled.value,
    component
  });
  return apply;
}
const _export_sfc = (sfc, props) => {
  const target = sfc.__vccOpts || sfc;
  for (const [key, val] of props) {
    target[key] = val;
  }
  return target;
};
const _hoisted_1$1 = { class: "emby-config__header" };
const _hoisted_2$1 = { class: "emby-config__title" };
const _hoisted_3$1 = ["inert"];
const _hoisted_4$1 = { key: 0 };
const _hoisted_5$1 = {
  key: 1,
  role: "alert"
};
const _hoisted_6$1 = { class: "emby-settings-group" };
const _hoisted_7$1 = { class: "emby-settings-row" };
const _hoisted_8$1 = { class: "emby-settings-group" };
const _hoisted_9$1 = { class: "emby-settings-row" };
const _hoisted_10$1 = { class: "emby-settings-row" };
const _hoisted_11$1 = { class: "emby-settings-row" };
const _hoisted_12$1 = { class: "emby-settings-group" };
const _hoisted_13$1 = { class: "emby-settings-row" };
const _hoisted_14$1 = { class: "emby-settings-row" };
const _hoisted_15$1 = { class: "emby-settings-group" };
const _hoisted_16$1 = { class: "emby-settings-row" };
const _hoisted_17$1 = { class: "emby-settings-row" };
const _hoisted_18$1 = ["inert"];
const _sfc_main$1 = /* @__PURE__ */ Object.assign({ inheritAttrs: false }, {
  __name: "Config",
  props: { modelValue: Object, api: Object, disabled: Boolean },
  setup(__props) {
    const props = __props;
    const toast = inject("cc:toast");
    const root = ref(null);
    const body = ref(null);
    const loading = ref(false);
    const saving = ref(false);
    const error = ref("");
    const advanced = ref(false);
    const options = reactive({});
    let initialOptions;
    const policy = ref(null);
    const lists = ["allowed_servers", "whitelist", "blacklist", "approval_bypass_users"];
    let original;
    async function load() {
      loading.value = true;
      error.value = "";
      try {
        const result = await props.api.get("config");
        if (!(result == null ? void 0 : result.success) || !result.data) {
          error.value = (result == null ? void 0 : result.message) || "无法读取策略，请确认插件已启用。";
          return;
        }
        const { cc_options, ...draft } = result.data;
        initialOptions = { ...cc_options || props.modelValue, telegram_bot_token: "", telegram_bot_token_clear: false };
        Object.assign(options, initialOptions);
        original = { ...draft };
        for (const key of lists) draft[key] = (draft[key] || []).join(", ");
        policy.value = draft;
      } catch {
        error.value = "读取策略失败，请确认插件已启用后重试。";
      } finally {
        loading.value = false;
      }
    }
    onMounted(load);
    function parseList(raw) {
      return [...new Set((raw || "").split(/[,，\n]/).map((value) => value.trim()).filter(Boolean))];
    }
    function hostControl(selector) {
      var _a, _b;
      return (_b = (_a = root.value) == null ? void 0 : _a.closest(".standard-config-dialog")) == null ? void 0 : _b.querySelector(selector);
    }
    function close() {
      const button = hostControl(".standard-config-dialog-header .app-dialog-close");
      if (!button || button.disabled) return false;
      button.click();
      return true;
    }
    async function showStatistics() {
      const card = document.querySelector('.installed-section .plugin-library-card__card-action[aria-label="查看 Emby 用户管理 数据统计"]');
      if (!card || !close()) return toast.info("请关闭配置并点击已安装的 Emby 用户管理卡片。");
      await nextTick();
      card.click();
    }
    async function toggleAdvanced() {
      advanced.value = !advanced.value;
      await nextTick();
      body.value.scrollTop = 0;
    }
    async function save() {
      if (saving.value || !policy.value || props.disabled) return;
      const draft = { ...policy.value };
      for (const key of lists) draft[key] = parseList(draft[key]);
      draft.approval_tg_chat_id = (draft.approval_tg_chat_id || "").trim();
      const changed = Object.keys(options).some((key) => options[key] !== initialOptions[key]);
      saving.value = true;
      try {
        if (JSON.stringify(draft) !== JSON.stringify(original)) {
          const result = await props.api.post("config", draft);
          if (!(result == null ? void 0 : result.success)) return toast.error((result == null ? void 0 : result.message) || "保存策略失败");
          original = result.data;
          policy.value.revision = result.data.revision;
          if (changed) toast.success("准入与审批策略已保存，正在保存 CC 设置");
        }
        if (changed) {
          await props.api.saveOptions({ ...options });
          options.telegram_bot_token = "";
        }
        toast.success("配置已保存");
        close();
      } catch {
        toast.error("保存失败，请检查配置并重试");
      } finally {
        saving.value = false;
      }
    }
    return (_ctx, _cache) => {
      const _component_v_icon = resolveComponent("v-icon");
      const _component_v_spacer = resolveComponent("v-spacer");
      const _component_v_btn = resolveComponent("v-btn");
      const _component_v_switch = resolveComponent("v-switch");
      const _component_v_text_field = resolveComponent("v-text-field");
      const _component_v_checkbox = resolveComponent("v-checkbox");
      const _component_v_select = resolveComponent("v-select");
      const _component_v_textarea = resolveComponent("v-textarea");
      return openBlock(), createElementBlock("div", {
        ref_key: "root",
        ref: root,
        class: "emby-config"
      }, [
        createElementVNode("div", _hoisted_1$1, [
          createElementVNode("div", _hoisted_2$1, [
            createVNode(_component_v_icon, {
              icon: [unref(mdiAccountCogOutline)],
              size: "20",
              color: "primary"
            }, null, 8, ["icon"]),
            _cache[17] || (_cache[17] = createElementVNode("span", null, "Emby 用户管理配置", -1))
          ]),
          createVNode(_component_v_spacer),
          createVNode(_component_v_btn, {
            size: "small",
            variant: "text",
            "aria-expanded": advanced.value,
            onClick: toggleAdvanced
          }, {
            default: withCtx(() => [
              createTextVNode(toDisplayString(advanced.value ? "收起设置" : "CC 设置"), 1)
            ]),
            _: 1
          }, 8, ["aria-expanded"]),
          createVNode(_component_v_btn, {
            icon: [unref(mdiClose)],
            variant: "text",
            size: "small",
            rounded: "lg",
            "aria-label": "关闭",
            disabled: saving.value,
            onClick: close
          }, null, 8, ["icon", "disabled"])
        ]),
        createElementVNode("div", {
          ref_key: "body",
          ref: body,
          class: "emby-config__body",
          inert: saving.value || __props.disabled || void 0
        }, [
          loading.value ? (openBlock(), createElementBlock("div", _hoisted_4$1, "正在加载配置…")) : error.value ? (openBlock(), createElementBlock("div", _hoisted_5$1, [
            createTextVNode(toDisplayString(error.value) + " ", 1),
            createVNode(_component_v_btn, {
              size: "small",
              onClick: load
            }, {
              default: withCtx(() => [..._cache[18] || (_cache[18] = [
                createTextVNode("重试", -1)
              ])]),
              _: 1
            })
          ])) : createCommentVNode("", true),
          policy.value ? (openBlock(), createElementBlock(Fragment, { key: 2 }, [
            createElementVNode("div", _hoisted_6$1, [
              createElementVNode("div", _hoisted_7$1, [
                _cache[19] || (_cache[19] = createElementVNode("div", { class: "emby-settings-row__meta" }, [
                  createElementVNode("div", { class: "emby-settings-row__title" }, "打开组件"),
                  createElementVNode("div", { class: "emby-settings-row__desc" }, "在仪表盘「插件组件」中查看准入分布、订阅和待审批申请")
                ], -1)),
                createVNode(_component_v_switch, {
                  "aria-label": "打开组件",
                  modelValue: options.dashboard_widget,
                  "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => options.dashboard_widget = $event),
                  color: "primary",
                  inset: "",
                  density: "compact",
                  "hide-details": ""
                }, null, 8, ["modelValue"])
              ])
            ]),
            advanced.value ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
              _cache[23] || (_cache[23] = createElementVNode("div", { class: "emby-config__section-label" }, "CC 账号权限与通知", -1)),
              createElementVNode("div", _hoisted_8$1, [
                createElementVNode("div", _hoisted_9$1, [
                  _cache[20] || (_cache[20] = createElementVNode("div", { class: "emby-settings-row__meta" }, [
                    createElementVNode("div", { class: "emby-settings-row__title" }, "允许管理同名 CC 普通账号"),
                    createElementVNode("div", { class: "emby-settings-row__desc" }, "允许停用或删除同名账号、清理订阅。操作前请确认账号归属。")
                  ], -1)),
                  createVNode(_component_v_switch, {
                    "aria-label": "允许管理同名 CC 普通账号",
                    modelValue: options.manage_cc,
                    "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => options.manage_cc = $event),
                    color: "primary",
                    inset: "",
                    density: "compact",
                    "hide-details": ""
                  }, null, 8, ["modelValue"])
                ]),
                createElementVNode("div", _hoisted_10$1, [
                  _cache[21] || (_cache[21] = createElementVNode("div", { class: "emby-settings-row__meta" }, [
                    createElementVNode("div", { class: "emby-settings-row__title" }, "允许修改 Emby 账号"),
                    createElementVNode("div", { class: "emby-settings-row__desc" }, "允许管理员创建、修改和删除 Emby 账号及权限。")
                  ], -1)),
                  createVNode(_component_v_switch, {
                    "aria-label": "允许修改 Emby 账号",
                    modelValue: options.manage_emby,
                    "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => options.manage_emby = $event),
                    color: "primary",
                    inset: "",
                    density: "compact",
                    "hide-details": ""
                  }, null, 8, ["modelValue"])
                ]),
                createElementVNode("div", _hoisted_11$1, [
                  _cache[22] || (_cache[22] = createElementVNode("div", { class: "emby-settings-row__meta" }, "允许发送审批通知", -1)),
                  createVNode(_component_v_switch, {
                    "aria-label": "允许发送审批通知",
                    modelValue: options.notification_enabled,
                    "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => options.notification_enabled = $event),
                    color: "primary",
                    inset: "",
                    density: "compact",
                    "hide-details": ""
                  }, null, 8, ["modelValue"])
                ])
              ]),
              createVNode(_component_v_text_field, {
                modelValue: options.telegram_bot_token,
                "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => options.telegram_bot_token = $event),
                type: "password",
                autocomplete: "new-password",
                disabled: options.telegram_bot_token_clear,
                variant: "outlined",
                density: "compact",
                label: options.telegram_bot_token_configured ? "Telegram 审批专用 Bot Token（已设置，留空保留）" : "Telegram 审批专用 Bot Token",
                hint: "仅使用独立机器人，请勿复用 CC 正在收消息的 Bot。",
                "persistent-hint": ""
              }, null, 8, ["modelValue", "disabled", "label"]),
              options.telegram_bot_token_configured ? (openBlock(), createBlock(_component_v_checkbox, {
                key: 0,
                modelValue: options.telegram_bot_token_clear,
                "onUpdate:modelValue": [
                  _cache[5] || (_cache[5] = ($event) => options.telegram_bot_token_clear = $event),
                  _cache[6] || (_cache[6] = (value) => {
                    if (value) options.telegram_bot_token = "";
                  })
                ],
                label: "清除已保存的 Bot Token",
                density: "compact",
                "hide-details": ""
              }, null, 8, ["modelValue"])) : createCommentVNode("", true)
            ], 64)) : createCommentVNode("", true),
            _cache[28] || (_cache[28] = createElementVNode("div", { class: "emby-config__section-label" }, "准入控制", -1)),
            createElementVNode("div", _hoisted_12$1, [
              createElementVNode("div", _hoisted_13$1, [
                _cache[24] || (_cache[24] = createElementVNode("div", { class: "emby-settings-row__meta" }, [
                  createElementVNode("div", { class: "emby-settings-row__title" }, "启用准入控制"),
                  createElementVNode("div", { class: "emby-settings-row__desc" }, "仅校验 /emby_request 申请，不拦截 CC 原生登录或订阅")
                ], -1)),
                createVNode(_component_v_switch, {
                  "aria-label": "启用准入控制",
                  modelValue: policy.value.enabled,
                  "onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => policy.value.enabled = $event),
                  color: "primary",
                  inset: "",
                  density: "compact",
                  "hide-details": ""
                }, null, 8, ["modelValue"])
              ]),
              createElementVNode("div", _hoisted_14$1, [
                _cache[25] || (_cache[25] = createElementVNode("div", { class: "emby-settings-row__meta" }, [
                  createElementVNode("div", { class: "emby-settings-row__title" }, "允许 Emby 管理员提交申请"),
                  createElementVNode("div", { class: "emby-settings-row__desc" }, "关闭后仅普通 Emby 账号可通过准入校验")
                ], -1)),
                createVNode(_component_v_switch, {
                  "aria-label": "允许 Emby 管理员提交申请",
                  modelValue: policy.value.allow_emby_admin,
                  "onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => policy.value.allow_emby_admin = $event),
                  color: "primary",
                  inset: "",
                  density: "compact",
                  "hide-details": ""
                }, null, 8, ["modelValue"])
              ])
            ]),
            createVNode(_component_v_select, {
              modelValue: policy.value.allow_mode,
              "onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => policy.value.allow_mode = $event),
              items: [
                { title: "全部允许", value: "all" },
                { title: "白名单模式", value: "whitelist" },
                { title: "黑名单模式", value: "blacklist" }
              ],
              "item-title": "title",
              "item-value": "value",
              label: "准入模式",
              variant: "outlined",
              density: "compact",
              "hide-details": "auto"
            }, null, 8, ["modelValue"]),
            createVNode(_component_v_text_field, {
              modelValue: policy.value.allowed_servers,
              "onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => policy.value.allowed_servers = $event),
              label: "允许申请的 Emby 实例名称（多个用逗号分隔，留空表示全部）",
              variant: "outlined",
              density: "compact",
              "hide-details": "auto"
            }, null, 8, ["modelValue"]),
            createVNode(_component_v_textarea, {
              modelValue: policy.value.whitelist,
              "onUpdate:modelValue": _cache[11] || (_cache[11] = ($event) => policy.value.whitelist = $event),
              label: "允许申请的白名单用户名（逗号或换行分隔）",
              variant: "outlined",
              rows: "2",
              density: "compact",
              "hide-details": "auto"
            }, null, 8, ["modelValue"]),
            createVNode(_component_v_textarea, {
              modelValue: policy.value.blacklist,
              "onUpdate:modelValue": _cache[12] || (_cache[12] = ($event) => policy.value.blacklist = $event),
              label: "禁止申请的黑名单用户名（逗号或换行分隔）",
              variant: "outlined",
              rows: "2",
              density: "compact",
              "hide-details": "auto"
            }, null, 8, ["modelValue"]),
            _cache[29] || (_cache[29] = createElementVNode("div", { class: "emby-config__section-label mt-1" }, "普通用户订阅审批", -1)),
            createElementVNode("div", _hoisted_15$1, [
              createElementVNode("div", _hoisted_16$1, [
                _cache[26] || (_cache[26] = createElementVNode("div", { class: "emby-settings-row__meta" }, [
                  createElementVNode("div", { class: "emby-settings-row__title" }, "开启订阅审批"),
                  createElementVNode("div", { class: "emby-settings-row__desc" }, "普通用户通过 /emby_request 申请订阅时，审批通过后才提交到 CC")
                ], -1)),
                createVNode(_component_v_switch, {
                  "aria-label": "开启订阅审批",
                  modelValue: policy.value.subscribe_approval_enabled,
                  "onUpdate:modelValue": _cache[13] || (_cache[13] = ($event) => policy.value.subscribe_approval_enabled = $event),
                  color: "primary",
                  inset: "",
                  density: "compact",
                  "hide-details": ""
                }, null, 8, ["modelValue"])
              ]),
              createElementVNode("div", _hoisted_17$1, [
                _cache[27] || (_cache[27] = createElementVNode("div", { class: "emby-settings-row__meta" }, [
                  createElementVNode("div", { class: "emby-settings-row__title" }, "推送 Telegram 审批卡片"),
                  createElementVNode("div", { class: "emby-settings-row__desc" }, "发送带海报、简介与「通过并提交 CC / 标记手动入库 / 拒绝申请」按钮通知")
                ], -1)),
                createVNode(_component_v_switch, {
                  "aria-label": "推送 Telegram 审批卡片",
                  modelValue: policy.value.approval_notify_telegram,
                  "onUpdate:modelValue": _cache[14] || (_cache[14] = ($event) => policy.value.approval_notify_telegram = $event),
                  color: "primary",
                  inset: "",
                  density: "compact",
                  "hide-details": ""
                }, null, 8, ["modelValue"])
              ])
            ]),
            createVNode(_component_v_text_field, {
              modelValue: policy.value.approval_tg_chat_id,
              "onUpdate:modelValue": _cache[15] || (_cache[15] = ($event) => policy.value.approval_tg_chat_id = $event),
              label: "审批通知 Telegram Chat ID（可选，留空发给首个已绑定的可用管理员）",
              variant: "outlined",
              density: "compact",
              "hide-details": "auto"
            }, null, 8, ["modelValue"]),
            createVNode(_component_v_textarea, {
              modelValue: policy.value.approval_bypass_users,
              "onUpdate:modelValue": _cache[16] || (_cache[16] = ($event) => policy.value.approval_bypass_users = $event),
              label: "免审批直通用户名单（逗号或换行分隔，名单内用户订阅直接提交 CC）",
              variant: "outlined",
              rows: "2",
              density: "compact",
              "hide-details": "auto"
            }, null, 8, ["modelValue"])
          ], 64)) : createCommentVNode("", true)
        ], 8, _hoisted_3$1),
        createElementVNode("div", {
          class: "emby-config__footer",
          inert: saving.value || void 0
        }, [
          createVNode(_component_v_btn, {
            size: "small",
            variant: "outlined",
            rounded: "lg",
            "prepend-icon": [unref(mdiDatabaseEyeOutline)],
            onClick: showStatistics
          }, {
            default: withCtx(() => [..._cache[30] || (_cache[30] = [
              createTextVNode(" 查看用户与审批 ", -1)
            ])]),
            _: 1
          }, 8, ["prepend-icon"]),
          createVNode(_component_v_spacer),
          createVNode(_component_v_btn, {
            size: "small",
            variant: "text",
            color: "primary",
            rounded: "lg",
            onClick: close
          }, {
            default: withCtx(() => [..._cache[31] || (_cache[31] = [
              createTextVNode("取消", -1)
            ])]),
            _: 1
          }),
          createVNode(_component_v_btn, {
            size: "small",
            color: "primary",
            variant: "flat",
            rounded: "lg",
            onClick: save,
            loading: saving.value,
            disabled: !policy.value || __props.disabled
          }, {
            default: withCtx(() => [..._cache[32] || (_cache[32] = [
              createTextVNode("保存", -1)
            ])]),
            _: 1
          }, 8, ["loading", "disabled"])
        ], 8, _hoisted_18$1)
      ], 512);
    };
  }
});
const Config = /* @__PURE__ */ _export_sfc(_sfc_main$1, [["__scopeId", "data-v-61712d60"]]);
const _hoisted_1 = { class: "emby-page" };
const _hoisted_2 = { class: "emby-topbar" };
const _hoisted_3 = { class: "emby-topbar__left" };
const _hoisted_4 = { class: "emby-topbar__icon" };
const _hoisted_5 = { class: "emby-topbar__heading" };
const _hoisted_6 = { class: "emby-topbar__title-row" };
const _hoisted_7 = { class: "emby-tag" };
const _hoisted_8 = { class: "emby-topbar__actions" };
const _hoisted_9 = { class: "emby-toolbar" };
const _hoisted_10 = { class: "emby-toolbar__left" };
const _hoisted_11 = {
  class: "emby-pills emby-pills--mode",
  role: "tablist",
  "aria-label": "功能视图切换"
};
const _hoisted_12 = {
  class: "emby-pills",
  role: "group",
  "aria-label": "用户状态筛选"
};
const _hoisted_13 = ["onClick"];
const _hoisted_14 = {
  class: "emby-sub-counter",
  title: "全员电影与剧集订阅总数"
};
const _hoisted_15 = {
  key: 1,
  class: "emby-pills",
  role: "group",
  "aria-label": "审批状态筛选"
};
const _hoisted_16 = ["onClick"];
const _hoisted_17 = { class: "emby-toolbar__right" };
const _hoisted_18 = { class: "d-flex flex-wrap align-center justify-space-between ga-2" };
const _hoisted_19 = {
  key: 1,
  class: "emby-empty"
};
const _hoisted_20 = { class: "text-subtitle-1 font-weight-bold" };
const _hoisted_21 = { class: "text-body-2 text-medium-emphasis mt-1 mb-3" };
const _hoisted_22 = {
  key: 2,
  class: "emby-approval-list"
};
const _hoisted_23 = { class: "emby-approval-card__poster" };
const _hoisted_24 = ["src", "alt"];
const _hoisted_25 = {
  key: 1,
  class: "emby-approval-card__poster-fallback"
};
const _hoisted_26 = { class: "emby-approval-card__main" };
const _hoisted_27 = { class: "emby-approval-card__title-row" };
const _hoisted_28 = { class: "emby-approval-card__title" };
const _hoisted_29 = {
  key: 0,
  class: "emby-approval-card__year"
};
const _hoisted_30 = {
  key: 1,
  class: "emby-chip is-neutral"
};
const _hoisted_31 = {
  key: 2,
  class: "emby-approval-card__vote"
};
const _hoisted_32 = { class: "emby-approval-card__meta" };
const _hoisted_33 = ["title"];
const _hoisted_34 = { class: "emby-approval-card__actions" };
const _hoisted_35 = {
  key: 0,
  class: "emby-empty"
};
const _hoisted_36 = { class: "text-subtitle-1 font-weight-bold" };
const _hoisted_37 = { class: "text-body-2 text-medium-emphasis mt-1 mb-3" };
const _hoisted_38 = {
  key: 1,
  class: "emby-grid"
};
const _hoisted_39 = { class: "emby-card__head" };
const _hoisted_40 = { class: "emby-card__avatar" };
const _hoisted_41 = { class: "emby-card__identity" };
const _hoisted_42 = { class: "emby-card__name-line" };
const _hoisted_43 = ["title"];
const _hoisted_44 = {
  key: 1,
  class: "emby-chip is-success"
};
const _hoisted_45 = {
  key: 2,
  class: "emby-chip is-error"
};
const _hoisted_46 = {
  key: 3,
  class: "emby-chip is-primary"
};
const _hoisted_47 = {
  key: 4,
  class: "emby-chip is-info"
};
const _hoisted_48 = ["onClick"];
const _hoisted_49 = ["title"];
const _hoisted_50 = ["title"];
const _hoisted_51 = { class: "emby-card__stats" };
const _hoisted_52 = ["onClick"];
const _hoisted_53 = ["title"];
const _hoisted_54 = { class: "emby-card__footer" };
const _hoisted_55 = { class: "d-flex align-center ga-2" };
const _hoisted_56 = { class: "eum-row" };
const _hoisted_57 = { class: "eum-wide" };
const _hoisted_58 = { class: "eum-wide" };
const _hoisted_59 = { class: "eum-row" };
const _hoisted_60 = {
  key: 0,
  class: "text-caption text-medium-emphasis"
};
const _hoisted_61 = {
  key: 1,
  class: "eum-row"
};
const _hoisted_62 = { class: "font-weight-bold mb-1" };
const _hoisted_63 = { class: "d-flex align-center ga-2" };
const _hoisted_64 = { class: "emby-pwd-box" };
const _hoisted_65 = { class: "d-flex align-center justify-space-between" };
const _hoisted_66 = { class: "d-flex align-center ga-2 text-body-2 font-weight-medium" };
const _hoisted_67 = { class: "eum-row" };
const _hoisted_68 = {
  key: 0,
  class: "text-caption text-medium-emphasis"
};
const _hoisted_69 = {
  key: 1,
  class: "eum-row"
};
const _hoisted_70 = { class: "d-flex align-center ga-2" };
const _hoisted_71 = { class: "d-flex align-center ga-2" };
const _hoisted_72 = {
  key: 1,
  class: "text-center py-6 text-medium-emphasis text-body-2"
};
const _hoisted_73 = {
  key: 0,
  class: "text-caption text-medium-emphasis"
};
const _hoisted_74 = {
  key: 1,
  class: "text-caption ms-1"
};
const _hoisted_75 = { class: "d-flex align-center ga-2" };
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "AppPage",
  props: {
    api: {
      type: Object,
      default: () => ({})
    },
    pluginId: {
      type: String,
      default: "EmbyUserManager"
    },
    navKey: {
      type: String,
      default: "main"
    }
  },
  emits: ["action", "switch", "close"],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    const toast = inject("cc:toast", null);
    const manageCc = ref(false);
    const manageEmby = ref(false);
    const loading = ref(false);
    let detailsRequest = 0;
    let overviewRequest = 0;
    const savingConfig = ref(false);
    const activeTab = ref(props.navKey === "approvals" ? "approvals" : "users");
    const keyword = ref("");
    const filters = ["allowed", "blocked", "disabled", "registered"];
    const statusFilter = ref(filters.find((key) => key === props.navKey) || "all");
    const approvalFilter = ref("pending");
    const actingApprovalIds = ref({});
    const batchApproving = ref(false);
    const clearingHistory = ref(false);
    const config = ref({
      enabled: true,
      allow_mode: "all",
      whitelist: [],
      blacklist: [],
      allowed_servers: [],
      allow_emby_admin: true,
      subscribe_approval_enabled: false,
      approval_bypass_users: [],
      approval_notify_telegram: true,
      approval_tg_chat_id: ""
    });
    const servers = ref([]);
    const stats = ref({
      emby_user_count: 0,
      cc_registered_count: 0,
      allowed_user_count: 0,
      total_subscribe_count: 0,
      pending_approval_count: 0
    });
    const users = ref([]);
    const approvals = ref([]);
    const settingsDialog = ref(false);
    const whitelistInput = ref("");
    const blacklistInput = ref("");
    const approvalBypassInput = ref("");
    const createDialog = ref(false);
    const creatingUser = ref(false);
    const showCreatePassword = ref(false);
    const createdCredential = ref(null);
    const createForm = reactive({
      server: "",
      username: "",
      password: "",
      copy_from_user_id: "",
      is_admin: false,
      is_hidden: true,
      enable_all_folders: true,
      enabled_folders: [],
      enable_remote_access: true,
      enable_downloading: true,
      enable_video_transcoding: true,
      enable_audio_transcoding: true,
      simultaneous_stream_limit: 0,
      add_to_whitelist: false,
      add_to_approval_bypass: false
    });
    const editDialog = ref(false);
    const editLoading = ref(false);
    const savingEdit = ref(false);
    const showEditPassword = ref(false);
    const editTargetUser = ref(null);
    const editForm = reactive({
      server: "",
      user_id: "",
      username: "",
      new_username: "",
      change_password: false,
      new_password: "",
      cc_is_active: true,
      is_admin: false,
      is_disabled: false,
      is_hidden: true,
      enable_all_folders: true,
      enabled_folders: [],
      enable_remote_access: true,
      enable_downloading: true,
      enable_video_transcoding: true,
      enable_audio_transcoding: true,
      simultaneous_stream_limit: 0
    });
    const subDialog = ref(false);
    const subDialogUser = ref("");
    const subDialogLoading = ref(false);
    const userSubscribes = ref([]);
    const deleteDialog = ref(false);
    const deleteTargetUser = ref(null);
    const deleteFromEmby = ref(false);
    const deleteCcUser = ref(true);
    const deleteWithSubscribes = ref(false);
    const deletingUser = ref(false);
    const resolvedPluginId = computed(() => props.pluginId || "EmbyUserManager");
    const createServerObj = computed(() => servers.value.find((s) => s.name === createForm.server) || servers.value[0]);
    const createServerFolders = computed(() => {
      var _a;
      return ((_a = createServerObj.value) == null ? void 0 : _a.folders) || [];
    });
    const createTemplateUsers = computed(() => {
      var _a;
      return ((_a = createServerObj.value) == null ? void 0 : _a.users) || [];
    });
    const editServerObj = computed(() => servers.value.find((s) => s.name === editForm.server) || servers.value[0]);
    const editServerFolders = ref([]);
    const filterPills = computed(() => [
      { value: "all", label: "全部", count: users.value.length },
      { value: "allowed", label: "准入通过", count: users.value.filter((u) => u.access_status === "allowed").length },
      {
        value: "blocked",
        label: "准入拦截",
        count: users.value.filter((u) => u.access_status === "blocked").length
      },
      { value: "disabled", label: "已禁用", count: users.value.filter((u) => u.access_status === "disabled").length },
      { value: "registered", label: "已关联 CC", count: stats.value.cc_registered_count }
    ]);
    const pendingApprovalCount = computed(() => approvals.value.filter((item) => item.status === "pending").length);
    const handledApprovalCount = computed(() => approvals.value.filter((item) => item.status !== "pending").length);
    const approvalPills = computed(() => [
      { value: "pending", label: "待审批", count: pendingApprovalCount.value },
      {
        value: "approved",
        label: "已通过",
        count: approvals.value.filter((i) => i.status === "approved").length
      },
      {
        value: "manual",
        label: "手动入库",
        count: approvals.value.filter((i) => i.status === "manual").length
      },
      {
        value: "rejected",
        label: "已拒绝",
        count: approvals.value.filter((i) => i.status === "rejected").length
      },
      { value: "all", label: "全部", count: approvals.value.length }
    ]);
    function notifySuccess(msg) {
      toast == null ? void 0 : toast.success(msg);
    }
    function notifyError(msg) {
      toast == null ? void 0 : toast.error(msg);
    }
    function parseListText(text) {
      return (text || "").replace(/\n/g, ",").split(",").map((item) => item.trim()).filter((item, idx, arr) => Boolean(item) && arr.indexOf(item) === idx);
    }
    async function fetchOverview() {
      var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
      if (!((_a = props.api) == null ? void 0 : _a.get)) return;
      const version = ++overviewRequest;
      loading.value = true;
      try {
        const res = await props.api.get(`plugin/${resolvedPluginId.value}/overview`);
        if (version !== overviewRequest) return;
        if (!(res == null ? void 0 : res.success)) return notifyError((res == null ? void 0 : res.message) || "加载失败");
        manageCc.value = res.data.manage_cc;
        manageEmby.value = res.data.manage_emby;
        for (const message of res.data.errors || []) notifyError(message);
        if (res.data) {
          config.value = {
            revision: (_b = res.data.config) == null ? void 0 : _b.revision,
            enabled: Boolean(((_c = res.data.config) == null ? void 0 : _c.enabled) ?? true),
            allow_mode: ((_d = res.data.config) == null ? void 0 : _d.allow_mode) || "all",
            whitelist: ((_e = res.data.config) == null ? void 0 : _e.whitelist) || [],
            blacklist: ((_f = res.data.config) == null ? void 0 : _f.blacklist) || [],
            allowed_servers: ((_g = res.data.config) == null ? void 0 : _g.allowed_servers) || [],
            allow_emby_admin: Boolean(((_h = res.data.config) == null ? void 0 : _h.allow_emby_admin) ?? true),
            subscribe_approval_enabled: Boolean(((_i = res.data.config) == null ? void 0 : _i.subscribe_approval_enabled) ?? false),
            approval_bypass_users: ((_j = res.data.config) == null ? void 0 : _j.approval_bypass_users) || [],
            approval_notify_telegram: Boolean(((_k = res.data.config) == null ? void 0 : _k.approval_notify_telegram) ?? true),
            approval_tg_chat_id: String(((_l = res.data.config) == null ? void 0 : _l.approval_tg_chat_id) ?? "")
          };
          whitelistInput.value = config.value.whitelist.join(", ");
          blacklistInput.value = config.value.blacklist.join(", ");
          approvalBypassInput.value = config.value.approval_bypass_users.join(", ");
          servers.value = res.data.servers || [];
          stats.value = {
            ...stats.value,
            ...res.data.stats || {}
          };
          users.value = res.data.users || [];
          approvals.value = Array.isArray(res.data.approvals) ? res.data.approvals : [];
        }
      } catch (err) {
        notifyError("加载 Emby 用户概览失败");
      } finally {
        if (version === overviewRequest) loading.value = false;
      }
    }
    const filteredUsers = computed(() => {
      const kw = (keyword.value || "").trim().toLowerCase();
      return users.value.filter((user) => {
        if (kw && !user.username.toLowerCase().includes(kw)) return false;
        if (statusFilter.value === "registered" && !user.registered_in_cc) return false;
        if (statusFilter.value !== "all" && statusFilter.value !== "registered" && user.access_status !== statusFilter.value) {
          return false;
        }
        return true;
      });
    });
    const filteredApprovals = computed(() => {
      const kw = (keyword.value || "").trim().toLowerCase();
      return approvals.value.filter((item) => {
        if (approvalFilter.value !== "all" && item.status !== approvalFilter.value) return false;
        if (kw) {
          const hay = `${item.title || ""} ${item.username || ""} ${item.year || ""}`.toLowerCase();
          if (!hay.includes(kw)) return false;
        }
        return true;
      });
    });
    function approvalStatusLabel(status) {
      if (status === "approved") return "已通过并提交 CC";
      if (status === "manual") return "已标记手动入库";
      if (status === "rejected") return "已拒绝";
      return "待审批";
    }
    function jumpToUserApprovals(username) {
      activeTab.value = "approvals";
      approvalFilter.value = "pending";
      keyword.value = username;
    }
    function statusLabel(status) {
      if (status === "allowed") return "准入通过";
      if (status === "blocked") return "准入拦截";
      return "已禁用";
    }
    function allowModeLabel(mode) {
      if (mode === "whitelist") return `白名单 (${config.value.whitelist.length})`;
      if (mode === "blacklist") return `黑名单 (${config.value.blacklist.length})`;
      return "全部允许";
    }
    function subscriptionDate(value) {
      if (!value) return "-";
      const date = typeof value === "number" ? new Date(value * 1e3) : new Date(value);
      if (Number.isNaN(date.getTime())) return "-";
      const pad = (n) => String(n).padStart(2, "0");
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
    }
    function formatCompactTime(value) {
      if (!value) return "暂无活跃";
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return value;
      const diffSec = Math.floor((Date.now() - date.getTime()) / 1e3);
      if (diffSec >= 0 && diffSec < 60) return "刚刚";
      if (diffSec >= 60 && diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
      if (diffSec >= 3600 && diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
      if (diffSec >= 86400 && diffSec < 86400 * 7) return `${Math.floor(diffSec / 86400)} 天前`;
      const pad = (n) => String(n).padStart(2, "0");
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    }
    function primaryServerAccount(user) {
      const map = user.server_accounts || {};
      const firstServer = user.emby_servers[0];
      if (firstServer && map[firstServer]) return map[firstServer];
      const keys = Object.keys(map);
      return keys.length ? map[keys[0]] : null;
    }
    function userMetaSummary(user) {
      var _a;
      const serverPart = user.emby_servers.length ? user.emby_servers.join("、") : "仅本地记录";
      const acc = primaryServerAccount(user);
      if (!acc) return serverPart;
      const folderPart = acc.enable_all_folders ? "全部媒体库" : `${((_a = acc.enabled_folders) == null ? void 0 : _a.length) || 0} 个媒体库`;
      const pwdPart = user.requires_signin === false ? " · 免密" : "";
      return `${serverPart} · ${folderPart}${pwdPart}`;
    }
    async function copyPasswordText(pwd) {
      if (!pwd) return;
      try {
        await navigator.clipboard.writeText(pwd);
        notifySuccess("密码已复制到剪贴板");
      } catch {
        notifyError("无法访问剪贴板，请手动复制");
      }
    }
    function openCreateDialog() {
      if (!servers.value.length) {
        notifyError("当前没有已启用的 Emby 媒体服务器实例");
        return;
      }
      createForm.server = servers.value[0].name;
      createForm.username = "";
      createForm.password = "";
      createForm.copy_from_user_id = "";
      createForm.is_admin = false;
      createForm.is_hidden = true;
      createForm.enable_all_folders = true;
      createForm.enabled_folders = [];
      createForm.enable_remote_access = true;
      createForm.enable_downloading = true;
      createForm.enable_video_transcoding = true;
      createForm.enable_audio_transcoding = true;
      createForm.simultaneous_stream_limit = 0;
      createForm.add_to_whitelist = config.value.allow_mode === "whitelist";
      createForm.add_to_approval_bypass = false;
      showCreatePassword.value = false;
      createdCredential.value = null;
      createDialog.value = true;
    }
    async function submitCreateUser() {
      var _a, _b;
      if (!((_a = props.api) == null ? void 0 : _a.post) || creatingUser.value) return;
      const uname = createForm.username.trim();
      if (!uname) {
        notifyError("请输入新 Emby 用户名");
        return;
      }
      creatingUser.value = true;
      try {
        const generated = !createForm.password.trim();
        const password = generated ? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("") : createForm.password;
        const payload = {
          server: createForm.server,
          username: uname,
          password,
          copy_from_user_id: createForm.copy_from_user_id || "",
          add_to_whitelist: createForm.add_to_whitelist,
          add_to_approval_bypass: createForm.add_to_approval_bypass
        };
        if (!createForm.copy_from_user_id) {
          Object.assign(payload, {
            is_admin: createForm.is_admin,
            is_hidden: createForm.is_hidden,
            enable_all_folders: createForm.enable_all_folders,
            enabled_folders: createForm.enable_all_folders ? [] : createForm.enabled_folders,
            enable_remote_access: createForm.enable_remote_access,
            enable_downloading: createForm.enable_downloading,
            enable_video_transcoding: createForm.enable_video_transcoding,
            enable_audio_transcoding: createForm.enable_audio_transcoding,
            simultaneous_stream_limit: Number(createForm.simultaneous_stream_limit) || 0
          });
        }
        const res = await props.api.post(`plugin/${resolvedPluginId.value}/emby/user/create`, payload);
        if (res == null ? void 0 : res.success) {
          if ((_b = res.data) == null ? void 0 : _b.warning) toast == null ? void 0 : toast.warning(res.data.warning);
          else notifySuccess(res.message || "创建 Emby 账号成功");
          if (generated) {
            createdCredential.value = {
              username: res.data.username,
              password
            };
          } else {
            createDialog.value = false;
          }
          await fetchOverview();
        } else {
          notifyError((res == null ? void 0 : res.message) || "创建 Emby 账号失败");
        }
      } catch (err) {
        notifyError("创建 Emby 账号请求失败");
      } finally {
        creatingUser.value = false;
      }
    }
    async function loadEditServerDetail(user, serverName) {
      var _a, _b, _c, _d;
      const version = ++detailsRequest;
      const acc = (_a = user.server_accounts) == null ? void 0 : _a[serverName];
      editForm.user_id = "";
      editForm.server = serverName;
      editForm.username = user.username;
      editForm.new_username = user.username;
      editForm.change_password = false;
      editForm.new_password = "";
      editForm.cc_is_active = user.is_active;
      editServerFolders.value = ((_b = editServerObj.value) == null ? void 0 : _b.folders) || [];
      if (acc) {
        editForm.is_admin = acc.is_admin;
        editForm.is_disabled = acc.is_disabled;
        editForm.is_hidden = acc.is_hidden;
        editForm.enable_all_folders = acc.enable_all_folders;
        editForm.enabled_folders = [...acc.enabled_folders || []];
        editForm.enable_remote_access = acc.enable_remote_access;
        editForm.enable_downloading = acc.enable_downloading;
        editForm.enable_video_transcoding = acc.enable_video_transcoding;
        editForm.enable_audio_transcoding = acc.enable_audio_transcoding;
        editForm.simultaneous_stream_limit = acc.simultaneous_stream_limit || 0;
      }
      if (!((_c = props.api) == null ? void 0 : _c.get) || !(acc == null ? void 0 : acc.user_id)) return;
      editLoading.value = true;
      try {
        const res = await props.api.get(`plugin/${resolvedPluginId.value}/emby/user`, {
          params: { server: serverName, user_id: acc.user_id }
        });
        if (version !== detailsRequest) return;
        if (!(res == null ? void 0 : res.success) || ((_d = res.data) == null ? void 0 : _d.username) !== user.username) {
          notifyError((res == null ? void 0 : res.message) || "账号已变化，请刷新后再编辑");
          return;
        }
        if (res.data) {
          const p = res.data.policy || {};
          editForm.user_id = res.data.user_id || acc.user_id;
          editForm.new_username = res.data.username || user.username;
          editForm.is_admin = Boolean(p.is_admin);
          editForm.is_disabled = Boolean(p.is_disabled);
          editForm.is_hidden = Boolean(p.is_hidden ?? true);
          editForm.enable_all_folders = Boolean(p.enable_all_folders ?? true);
          editForm.enabled_folders = Array.isArray(p.enabled_folders) ? [...p.enabled_folders] : [];
          editForm.enable_remote_access = Boolean(p.enable_remote_access ?? true);
          editForm.enable_downloading = Boolean(p.enable_downloading ?? true);
          editForm.enable_video_transcoding = Boolean(p.enable_video_transcoding ?? true);
          editForm.enable_audio_transcoding = Boolean(p.enable_audio_transcoding ?? true);
          editForm.simultaneous_stream_limit = Number(p.simultaneous_stream_limit) || 0;
          if (Array.isArray(res.data.folders) && res.data.folders.length) {
            editServerFolders.value = res.data.folders;
          }
        }
      } catch (err) {
        notifyError("获取 Emby 用户实时详情失败，请刷新重试");
      } finally {
        if (version === detailsRequest) editLoading.value = false;
      }
    }
    async function openEditDialog(user) {
      if (!user.emby_servers.length) {
        notifyError("该账号仅存在于本地记录中，不在 Emby 服务器上");
        return;
      }
      editTargetUser.value = user;
      showEditPassword.value = false;
      editDialog.value = true;
      await loadEditServerDetail(user, user.emby_servers[0]);
    }
    async function onEditServerChange(nextServer) {
      if (!editTargetUser.value || !nextServer) return;
      await loadEditServerDetail(editTargetUser.value, nextServer);
    }
    async function submitEditUser() {
      var _a, _b, _c;
      if (!((_a = props.api) == null ? void 0 : _a.post) || !editForm.user_id || savingEdit.value || editLoading.value) return;
      if (!editForm.new_username.trim()) {
        notifyError("用户名不能为空");
        return;
      }
      savingEdit.value = true;
      try {
        const res = await props.api.post(`plugin/${resolvedPluginId.value}/emby/user/update`, {
          server: editForm.server,
          user_id: editForm.user_id,
          username: editForm.username,
          new_username: editForm.new_username.trim(),
          change_password: editForm.change_password,
          new_password: editForm.new_password,
          cc_user_id: (_b = editTargetUser.value) == null ? void 0 : _b.user_id,
          ...manageCc.value && ((_c = editTargetUser.value) == null ? void 0 : _c.registered_in_cc) && editForm.cc_is_active !== editTargetUser.value.is_active ? { cc_is_active: editForm.cc_is_active } : {},
          policy: {
            is_admin: editForm.is_admin,
            is_disabled: editForm.is_disabled,
            is_hidden: editForm.is_hidden,
            enable_all_folders: editForm.enable_all_folders,
            enabled_folders: editForm.enable_all_folders ? [] : editForm.enabled_folders,
            enable_remote_access: editForm.enable_remote_access,
            enable_downloading: editForm.enable_downloading,
            enable_video_transcoding: editForm.enable_video_transcoding,
            enable_audio_transcoding: editForm.enable_audio_transcoding,
            simultaneous_stream_limit: Number(editForm.simultaneous_stream_limit) || 0
          }
        });
        if (res == null ? void 0 : res.success) {
          notifySuccess(res.message || "Emby 用户信息已更新");
          editDialog.value = false;
          await fetchOverview();
        } else {
          notifyError((res == null ? void 0 : res.message) || "更新 Emby 用户失败");
          await fetchOverview();
        }
      } catch (err) {
        notifyError("更新 Emby 用户请求失败");
      } finally {
        savingEdit.value = false;
      }
    }
    async function toggleUserActive(user) {
      var _a;
      if (!((_a = props.api) == null ? void 0 : _a.post)) return;
      const nextActive = !user.is_active;
      try {
        const res = await props.api.post(`plugin/${resolvedPluginId.value}/user/status`, {
          username: user.username,
          cc_user_id: user.user_id,
          is_active: nextActive
        });
        if (res == null ? void 0 : res.success) {
          notifySuccess(res.message || "状态已更新");
          await fetchOverview();
        } else {
          notifyError((res == null ? void 0 : res.message) || "操作失败");
        }
      } catch (err) {
        notifyError("更新用户状态失败");
      }
    }
    async function updateAccessList(user, listType, action) {
      var _a;
      if (!((_a = props.api) == null ? void 0 : _a.post)) return;
      try {
        const res = await props.api.post(`plugin/${resolvedPluginId.value}/user/access-list`, {
          username: user.username,
          list_type: listType,
          action
        });
        if (res == null ? void 0 : res.success) {
          notifySuccess(res.message || "名单已更新");
          await fetchOverview();
        } else {
          notifyError((res == null ? void 0 : res.message) || "更新名单失败");
        }
      } catch (err) {
        notifyError("更新名单失败");
      }
    }
    async function handleApprovalAction(item, action) {
      var _a, _b;
      if (!((_a = props.api) == null ? void 0 : _a.post) || actingApprovalIds.value[item.id]) return;
      actingApprovalIds.value[item.id] = true;
      try {
        const res = await props.api.post(`plugin/${resolvedPluginId.value}/approval/action`, {
          request_id: item.id,
          action
        });
        if (res == null ? void 0 : res.success) {
          notifySuccess(res.message || "操作已完成");
          if (Array.isArray((_b = res.data) == null ? void 0 : _b.approvals)) {
            approvals.value = res.data.approvals;
          }
          await fetchOverview();
        } else {
          notifyError((res == null ? void 0 : res.message) || "处理审批失败");
        }
      } catch (err) {
        notifyError("处理审批请求失败");
      } finally {
        delete actingApprovalIds.value[item.id];
      }
    }
    async function approveAllFiltered() {
      var _a;
      const pendingIds = filteredApprovals.value.filter((i) => i.status === "pending").map((i) => i.id);
      if (!pendingIds.length || !((_a = props.api) == null ? void 0 : _a.post)) return;
      batchApproving.value = true;
      try {
        const res = await props.api.post(`plugin/${resolvedPluginId.value}/approval/action`, {
          request_ids: pendingIds,
          action: "approve"
        });
        if (res == null ? void 0 : res.success) {
          notifySuccess(res.message || "批量通过已完成");
          await fetchOverview();
        } else {
          notifyError((res == null ? void 0 : res.message) || "批量通过失败");
          await fetchOverview();
        }
      } catch (err) {
        notifyError("批量通过请求失败");
      } finally {
        batchApproving.value = false;
      }
    }
    async function clearApprovalHistory() {
      var _a, _b;
      if (!((_a = props.api) == null ? void 0 : _a.post)) return;
      clearingHistory.value = true;
      try {
        const res = await props.api.post(`plugin/${resolvedPluginId.value}/approval/clear`, {});
        if (res == null ? void 0 : res.success) {
          notifySuccess(res.message || "已清理历史审批记录");
          if (Array.isArray((_b = res.data) == null ? void 0 : _b.approvals)) {
            approvals.value = res.data.approvals;
          }
        } else {
          notifyError((res == null ? void 0 : res.message) || "清理历史记录失败");
        }
      } catch (err) {
        notifyError("清理历史记录请求失败");
      } finally {
        clearingHistory.value = false;
      }
    }
    const draft = ref({ ...config.value });
    watch(createDialog, (open) => {
      if (!open) {
        createdCredential.value = null;
        createForm.password = "";
      }
    });
    watch(() => createForm.server, () => {
      createForm.copy_from_user_id = "";
      createForm.enabled_folders = [];
    });
    watch(editDialog, (open) => {
      if (!open) {
        detailsRequest++;
        editForm.new_password = "";
      }
    });
    function openSettingsDialog() {
      draft.value = { ...config.value, allowed_servers: [...config.value.allowed_servers] };
      whitelistInput.value = config.value.whitelist.join(", ");
      blacklistInput.value = config.value.blacklist.join(", ");
      approvalBypassInput.value = config.value.approval_bypass_users.join(", ");
      settingsDialog.value = true;
    }
    async function savePolicyConfig() {
      var _a;
      if (!((_a = props.api) == null ? void 0 : _a.post)) return;
      savingConfig.value = true;
      try {
        const payload = {
          ...draft.value,
          allowed_servers: draft.value.allowed_servers || [],
          approval_tg_chat_id: (draft.value.approval_tg_chat_id || "").trim(),
          whitelist: parseListText(whitelistInput.value),
          blacklist: parseListText(blacklistInput.value),
          approval_bypass_users: parseListText(approvalBypassInput.value)
        };
        const res = await props.api.post(`plugin/${resolvedPluginId.value}/config`, payload);
        if (res == null ? void 0 : res.success) {
          notifySuccess("准入与订阅审批策略已保存");
          settingsDialog.value = false;
          await fetchOverview();
          emit("action");
        } else {
          notifyError((res == null ? void 0 : res.message) || "保存配置失败");
        }
      } catch (err) {
        notifyError("保存配置失败");
      } finally {
        savingConfig.value = false;
      }
    }
    async function openUserSubscribes(user) {
      var _a;
      if (!((_a = props.api) == null ? void 0 : _a.get)) return;
      subDialogUser.value = user.username;
      subDialog.value = true;
      subDialogLoading.value = true;
      userSubscribes.value = [];
      try {
        const res = await props.api.get(`plugin/${resolvedPluginId.value}/user/subscribes`, {
          params: { username: user.username }
        });
        if (user.username !== subDialogUser.value) return;
        if (!(res == null ? void 0 : res.success)) notifyError((res == null ? void 0 : res.message) || "读取用户订阅列表失败");
        if ((res == null ? void 0 : res.success) && Array.isArray(res.data)) {
          userSubscribes.value = res.data;
        }
      } catch (err) {
        notifyError("读取用户订阅列表失败");
      } finally {
        if (user.username === subDialogUser.value) subDialogLoading.value = false;
      }
    }
    function openDeleteUserDialog(user) {
      deleteTargetUser.value = user;
      deleteFromEmby.value = manageEmby.value && user.emby_servers.length > 0;
      deleteCcUser.value = false;
      deleteWithSubscribes.value = false;
      deleteDialog.value = true;
    }
    async function confirmDeleteUser() {
      var _a;
      if (!deleteTargetUser.value || !((_a = props.api) == null ? void 0 : _a.post)) return;
      if (!deleteFromEmby.value && !deleteCcUser.value && !deleteWithSubscribes.value) {
        notifyError("请至少勾选一项要删除或清理的内容");
        return;
      }
      deletingUser.value = true;
      try {
        const res = await props.api.post(`plugin/${resolvedPluginId.value}/user/delete`, {
          username: deleteTargetUser.value.username,
          delete_from_emby: deleteFromEmby.value,
          delete_cc_user: deleteCcUser.value,
          delete_subscribes: deleteWithSubscribes.value,
          cc_user_id: deleteTargetUser.value.user_id,
          emby_accounts: Object.fromEntries(Object.entries(deleteTargetUser.value.server_accounts || {}).map(([k, v]) => [k, v.user_id]))
        });
        if (res == null ? void 0 : res.success) {
          notifySuccess(res.message || "用户删除操作已完成");
          deleteDialog.value = false;
          await fetchOverview();
        } else {
          notifyError((res == null ? void 0 : res.message) || "删除用户失败");
          await fetchOverview();
        }
      } catch (err) {
        notifyError("删除用户失败");
      } finally {
        deletingUser.value = false;
      }
    }
    onMounted(() => {
      fetchOverview();
    });
    return (_ctx, _cache) => {
      const _component_v_icon = resolveComponent("v-icon");
      const _component_v_btn = resolveComponent("v-btn");
      const _component_v_alert = resolveComponent("v-alert");
      const _component_v_text_field = resolveComponent("v-text-field");
      const _component_v_progress_linear = resolveComponent("v-progress-linear");
      const _component_v_spacer = resolveComponent("v-spacer");
      const _component_v_list_item_title = resolveComponent("v-list-item-title");
      const _component_v_list_item = resolveComponent("v-list-item");
      const _component_v_divider = resolveComponent("v-divider");
      const _component_v_list = resolveComponent("v-list");
      const _component_v_menu = resolveComponent("v-menu");
      const _component_v_card_title = resolveComponent("v-card-title");
      const _component_v_select = resolveComponent("v-select");
      const _component_v_switch = resolveComponent("v-switch");
      const _component_v_checkbox = resolveComponent("v-checkbox");
      const _component_v_card = resolveComponent("v-card");
      const _component_v_card_text = resolveComponent("v-card-text");
      const _component_v_card_actions = resolveComponent("v-card-actions");
      const _component_v_dialog = resolveComponent("v-dialog");
      const _component_v_textarea = resolveComponent("v-textarea");
      const _component_v_list_item_subtitle = resolveComponent("v-list-item-subtitle");
      return openBlock(), createElementBlock("div", _hoisted_1, [
        createElementVNode("header", _hoisted_2, [
          createElementVNode("div", _hoisted_3, [
            createElementVNode("div", _hoisted_4, [
              createVNode(_component_v_icon, {
                icon: [unref(mdiAccountGroupOutline)],
                size: "22"
              }, null, 8, ["icon"])
            ]),
            createElementVNode("div", _hoisted_5, [
              createElementVNode("div", _hoisted_6, [
                _cache[66] || (_cache[66] = createElementVNode("h2", null, "Emby 用户管理", -1)),
                createElementVNode("span", _hoisted_7, [
                  createVNode(_component_v_icon, {
                    icon: [unref(mdiServerOutline)],
                    size: "13"
                  }, null, 8, ["icon"]),
                  createTextVNode(" " + toDisplayString(servers.value.length ? servers.value.map((s) => s.name).join("、") : "未连接服务器"), 1)
                ]),
                createElementVNode("button", {
                  type: "button",
                  class: normalizeClass(["emby-tag emby-tag--clickable", config.value.enabled ? "is-active" : "is-muted"]),
                  onClick: openSettingsDialog
                }, [
                  createVNode(_component_v_icon, {
                    icon: config.value.enabled ? [unref(mdiShieldCheckOutline)] : [unref(mdiShieldOffOutline)],
                    size: "13"
                  }, null, 8, ["icon"]),
                  createTextVNode(" " + toDisplayString(config.value.enabled ? `准入：${allowModeLabel(config.value.allow_mode)}` : "准入已关闭"), 1)
                ], 2),
                createElementVNode("button", {
                  type: "button",
                  class: normalizeClass([
                    "emby-tag emby-tag--clickable",
                    pendingApprovalCount.value > 0 ? "is-warning" : config.value.subscribe_approval_enabled ? "is-active" : "is-muted"
                  ]),
                  onClick: _cache[0] || (_cache[0] = ($event) => config.value.subscribe_approval_enabled || approvals.value.length ? activeTab.value = "approvals" : openSettingsDialog())
                }, [
                  createVNode(_component_v_icon, {
                    icon: config.value.subscribe_approval_enabled ? [unref(mdiBellCheck)] : [unref(mdiBellSleepOutline)],
                    size: "13"
                  }, null, 8, ["icon"]),
                  createTextVNode(" " + toDisplayString(config.value.subscribe_approval_enabled ? pendingApprovalCount.value > 0 ? `订阅审批 · 待审 ${pendingApprovalCount.value}` : "订阅审批已开启" : "订阅审批已关闭"), 1)
                ], 2)
              ])
            ])
          ]),
          createElementVNode("div", _hoisted_8, [
            createVNode(_component_v_btn, {
              icon: [unref(mdiRefresh)],
              variant: "text",
              size: "small",
              rounded: "lg",
              "aria-label": "刷新列表",
              loading: loading.value,
              onClick: fetchOverview
            }, null, 8, ["icon", "loading"]),
            createVNode(_component_v_btn, {
              size: "small",
              variant: "outlined",
              rounded: "lg",
              "prepend-icon": [unref(mdiShieldLockOutline)],
              onClick: openSettingsDialog
            }, {
              default: withCtx(() => [..._cache[67] || (_cache[67] = [
                createTextVNode(" 准入与审批策略 ", -1)
              ])]),
              _: 1
            }, 8, ["prepend-icon"]),
            createVNode(_component_v_btn, {
              size: "small",
              color: "primary",
              variant: "flat",
              rounded: "lg",
              "prepend-icon": [unref(mdiAccountPlusOutline)],
              disabled: servers.value.length === 0 || !manageEmby.value,
              onClick: openCreateDialog
            }, {
              default: withCtx(() => [..._cache[68] || (_cache[68] = [
                createTextVNode(" 新建账号 ", -1)
              ])]),
              _: 1
            }, 8, ["prepend-icon", "disabled"])
          ])
        ]),
        !loading.value && (!manageEmby.value || !manageCc.value) ? (openBlock(), createBlock(_component_v_alert, {
          key: 0,
          density: "compact",
          variant: "tonal",
          type: "info",
          class: "mb-3 text-caption"
        }, {
          default: withCtx(() => [..._cache[69] || (_cache[69] = [
            createTextVNode(" 请在插件配置中按需开启账号管理权限。准入与审批仅适用于 /emby_request，不拦截 CC 原生登录或订阅。 ", -1)
          ])]),
          _: 1
        })) : createCommentVNode("", true),
        createElementVNode("section", _hoisted_9, [
          createElementVNode("div", _hoisted_10, [
            createElementVNode("div", _hoisted_11, [
              createElementVNode("button", {
                type: "button",
                class: normalizeClass(["emby-pill", { "is-active": activeTab.value === "users" }]),
                onClick: _cache[1] || (_cache[1] = ($event) => activeTab.value = "users")
              }, [
                createVNode(_component_v_icon, {
                  icon: [unref(mdiAccountMultipleOutline)],
                  size: "14"
                }, null, 8, ["icon"]),
                _cache[70] || (_cache[70] = createElementVNode("span", null, "用户列表", -1)),
                createElementVNode("strong", null, toDisplayString(users.value.length), 1)
              ], 2),
              createElementVNode("button", {
                type: "button",
                class: normalizeClass(["emby-pill", { "is-active": activeTab.value === "approvals" }]),
                onClick: _cache[2] || (_cache[2] = ($event) => activeTab.value = "approvals")
              }, [
                createVNode(_component_v_icon, {
                  icon: [unref(mdiClipboardListOutline)],
                  size: "14"
                }, null, 8, ["icon"]),
                _cache[71] || (_cache[71] = createElementVNode("span", null, "订阅审批", -1)),
                createElementVNode("strong", {
                  class: normalizeClass({ "is-alert": pendingApprovalCount.value > 0 })
                }, toDisplayString(pendingApprovalCount.value > 0 ? pendingApprovalCount.value : approvals.value.length), 3)
              ], 2)
            ]),
            activeTab.value === "users" ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
              createElementVNode("div", _hoisted_12, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(filterPills.value, (item) => {
                  return openBlock(), createElementBlock("button", {
                    key: item.value,
                    type: "button",
                    class: normalizeClass(["emby-pill", { "is-active": statusFilter.value === item.value }]),
                    onClick: ($event) => statusFilter.value = item.value
                  }, [
                    createElementVNode("span", null, toDisplayString(item.label), 1),
                    createElementVNode("strong", null, toDisplayString(item.count), 1)
                  ], 10, _hoisted_13);
                }), 128))
              ]),
              createElementVNode("span", _hoisted_14, [
                createVNode(_component_v_icon, {
                  icon: [unref(mdiPlaylistStar)],
                  size: "14"
                }, null, 8, ["icon"]),
                createTextVNode(" 订阅 " + toDisplayString(stats.value.total_subscribe_count), 1)
              ])
            ], 64)) : (openBlock(), createElementBlock("div", _hoisted_15, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(approvalPills.value, (item) => {
                return openBlock(), createElementBlock("button", {
                  key: item.value,
                  type: "button",
                  class: normalizeClass(["emby-pill", { "is-active": approvalFilter.value === item.value }]),
                  onClick: ($event) => approvalFilter.value = item.value
                }, [
                  createElementVNode("span", null, toDisplayString(item.label), 1),
                  createElementVNode("strong", null, toDisplayString(item.count), 1)
                ], 10, _hoisted_16);
              }), 128))
            ]))
          ]),
          createElementVNode("div", _hoisted_17, [
            activeTab.value === "approvals" && filteredApprovals.value.some((i) => i.status === "pending") ? (openBlock(), createBlock(_component_v_btn, {
              key: 0,
              size: "small",
              color: "success",
              variant: "tonal",
              rounded: "lg",
              "prepend-icon": [unref(mdiCheckAll)],
              loading: batchApproving.value,
              onClick: approveAllFiltered
            }, {
              default: withCtx(() => [..._cache[72] || (_cache[72] = [
                createTextVNode(" 全部通过 ", -1)
              ])]),
              _: 1
            }, 8, ["prepend-icon", "loading"])) : createCommentVNode("", true),
            activeTab.value === "approvals" && handledApprovalCount.value > 0 ? (openBlock(), createBlock(_component_v_btn, {
              key: 1,
              size: "small",
              variant: "outlined",
              rounded: "lg",
              "prepend-icon": [unref(mdiBroom)],
              loading: clearingHistory.value,
              onClick: clearApprovalHistory
            }, {
              default: withCtx(() => [..._cache[73] || (_cache[73] = [
                createTextVNode(" 清理历史 ", -1)
              ])]),
              _: 1
            }, 8, ["prepend-icon", "loading"])) : createCommentVNode("", true),
            createVNode(_component_v_text_field, {
              modelValue: keyword.value,
              "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => keyword.value = $event),
              class: "emby-search",
              "prepend-inner-icon": [unref(mdiMagnify)],
              placeholder: activeTab.value === "users" ? "搜索用户名..." : "搜索片名或申请人...",
              density: "compact",
              variant: "outlined",
              "hide-details": "",
              clearable: ""
            }, null, 8, ["modelValue", "prepend-inner-icon", "placeholder"])
          ])
        ]),
        loading.value ? (openBlock(), createBlock(_component_v_progress_linear, {
          key: 1,
          indeterminate: "",
          color: "primary",
          class: "mb-3",
          rounded: ""
        })) : createCommentVNode("", true),
        activeTab.value === "approvals" ? (openBlock(), createElementBlock(Fragment, { key: 2 }, [
          !config.value.subscribe_approval_enabled ? (openBlock(), createBlock(_component_v_alert, {
            key: 0,
            type: "info",
            variant: "tonal",
            density: "compact",
            rounded: "lg",
            class: "mb-3"
          }, {
            default: withCtx(() => [
              createElementVNode("div", _hoisted_18, [
                _cache[75] || (_cache[75] = createElementVNode("span", { class: "text-body-2" }, " 未开启普通用户审批，符合准入条件的 /emby_request 将直接提交到 CC。 ", -1)),
                createVNode(_component_v_btn, {
                  size: "x-small",
                  color: "primary",
                  variant: "flat",
                  rounded: "lg",
                  onClick: openSettingsDialog
                }, {
                  default: withCtx(() => [..._cache[74] || (_cache[74] = [
                    createTextVNode(" 前往开启 ", -1)
                  ])]),
                  _: 1
                })
              ])
            ]),
            _: 1
          })) : createCommentVNode("", true),
          !loading.value && filteredApprovals.value.length === 0 ? (openBlock(), createElementBlock("div", _hoisted_19, [
            createVNode(_component_v_icon, {
              icon: [unref(mdiClipboardSearchOutline)],
              size: "38",
              class: "mb-2 text-medium-emphasis"
            }, null, 8, ["icon"]),
            createElementVNode("div", _hoisted_20, toDisplayString(approvalFilter.value === "pending" && !keyword.value ? "暂无待审批订阅申请" : "未找到匹配的审批记录"), 1),
            createElementVNode("div", _hoisted_21, toDisplayString(approvalFilter.value === "pending" && !keyword.value ? "已绑定用户可发送 /emby_request movie 550 或 /emby_request tv 1399 1。仅此入口参与审批。" : "可切换状态筛选或清空搜索关键词查看其他记录"), 1),
            keyword.value || approvalFilter.value !== "all" ? (openBlock(), createBlock(_component_v_btn, {
              key: 0,
              size: "small",
              variant: "tonal",
              rounded: "lg",
              onClick: _cache[4] || (_cache[4] = ($event) => {
                keyword.value = "";
                approvalFilter.value = "all";
              })
            }, {
              default: withCtx(() => [..._cache[76] || (_cache[76] = [
                createTextVNode(" 查看全部记录 ", -1)
              ])]),
              _: 1
            })) : createCommentVNode("", true)
          ])) : (openBlock(), createElementBlock("div", _hoisted_22, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(filteredApprovals.value, (req) => {
              return openBlock(), createElementBlock("article", {
                key: req.id,
                class: normalizeClass(["emby-approval-card", `is-${req.status}`])
              }, [
                createElementVNode("div", _hoisted_23, [
                  req.poster ? (openBlock(), createElementBlock("img", {
                    key: 0,
                    src: req.poster,
                    alt: req.title,
                    loading: "lazy"
                  }, null, 8, _hoisted_24)) : (openBlock(), createElementBlock("div", _hoisted_25, [
                    createVNode(_component_v_icon, {
                      icon: req.type === "电影" ? [unref(mdiMovieOpenOutline)] : [unref(mdiTelevision)],
                      size: "24"
                    }, null, 8, ["icon"])
                  ]))
                ]),
                createElementVNode("div", _hoisted_26, [
                  createElementVNode("div", _hoisted_27, [
                    createElementVNode("span", _hoisted_28, toDisplayString(req.title), 1),
                    req.year ? (openBlock(), createElementBlock("span", _hoisted_29, "(" + toDisplayString(req.year) + ")", 1)) : createCommentVNode("", true),
                    createElementVNode("span", {
                      class: normalizeClass(["emby-chip", req.type === "电影" ? "is-success" : "is-info"])
                    }, toDisplayString(req.type === "电影" ? "电影" : "剧集"), 3),
                    req.type !== "电影" && req.season ? (openBlock(), createElementBlock("span", _hoisted_30, " 第 " + toDisplayString(req.season) + " 季 ", 1)) : createCommentVNode("", true),
                    req.vote && req.vote > 0 ? (openBlock(), createElementBlock("span", _hoisted_31, [
                      createVNode(_component_v_icon, {
                        icon: [unref(mdiStar)],
                        size: "13",
                        color: "warning"
                      }, null, 8, ["icon"]),
                      createTextVNode(" " + toDisplayString(Number(req.vote).toFixed(1)), 1)
                    ])) : createCommentVNode("", true)
                  ]),
                  createElementVNode("div", _hoisted_32, [
                    createElementVNode("span", null, [
                      createVNode(_component_v_icon, {
                        icon: [unref(mdiAccountOutline)],
                        size: "13"
                      }, null, 8, ["icon"]),
                      _cache[77] || (_cache[77] = createTextVNode(" 申请人：", -1)),
                      createElementVNode("b", null, toDisplayString(req.username), 1)
                    ]),
                    _cache[79] || (_cache[79] = createElementVNode("span", { class: "emby-dot" }, "·", -1)),
                    createElementVNode("span", null, toDisplayString(req.created_at || "-"), 1),
                    req.status !== "pending" && req.handled_by ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
                      _cache[78] || (_cache[78] = createElementVNode("span", { class: "emby-dot" }, "·", -1)),
                      createElementVNode("span", null, "由 " + toDisplayString(req.handled_by) + " 处理于 " + toDisplayString(req.handled_at || "-"), 1)
                    ], 64)) : createCommentVNode("", true)
                  ]),
                  req.overview ? (openBlock(), createElementBlock("div", {
                    key: 0,
                    class: "emby-approval-card__overview",
                    title: req.overview
                  }, toDisplayString(req.overview), 9, _hoisted_33)) : createCommentVNode("", true)
                ]),
                createElementVNode("div", _hoisted_34, [
                  req.status === "pending" ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
                    createVNode(_component_v_btn, {
                      size: "small",
                      color: "success",
                      variant: "flat",
                      rounded: "lg",
                      "prepend-icon": [unref(mdiCheckCircleOutline)],
                      loading: Boolean(actingApprovalIds.value[req.id]),
                      onClick: ($event) => handleApprovalAction(req, "approve")
                    }, {
                      default: withCtx(() => [..._cache[80] || (_cache[80] = [
                        createTextVNode(" 通过并提交 CC ", -1)
                      ])]),
                      _: 1
                    }, 8, ["prepend-icon", "loading", "onClick"]),
                    createVNode(_component_v_btn, {
                      size: "small",
                      color: "info",
                      variant: "tonal",
                      rounded: "lg",
                      "prepend-icon": [unref(mdiTrayArrowDown)],
                      loading: Boolean(actingApprovalIds.value[req.id]),
                      onClick: ($event) => handleApprovalAction(req, "manual")
                    }, {
                      default: withCtx(() => [..._cache[81] || (_cache[81] = [
                        createTextVNode(" 标记手动入库 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["prepend-icon", "loading", "onClick"]),
                    createVNode(_component_v_btn, {
                      size: "small",
                      color: "error",
                      variant: "tonal",
                      rounded: "lg",
                      "prepend-icon": [unref(mdiCloseCircleOutline)],
                      loading: Boolean(actingApprovalIds.value[req.id]),
                      onClick: ($event) => handleApprovalAction(req, "reject")
                    }, {
                      default: withCtx(() => [..._cache[82] || (_cache[82] = [
                        createTextVNode(" 拒绝申请 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["prepend-icon", "loading", "onClick"])
                  ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                    createElementVNode("span", {
                      class: normalizeClass(["emby-approval-badge", `is-${req.status}`])
                    }, [
                      createTextVNode(toDisplayString(approvalStatusLabel(req.status)) + " ", 1),
                      req.status === "approved" && req.subscribe_id ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
                        createTextVNode("#" + toDisplayString(req.subscribe_id), 1)
                      ], 64)) : createCommentVNode("", true)
                    ], 2),
                    createVNode(_component_v_btn, {
                      icon: [unref(mdiDeleteOutline)],
                      size: "x-small",
                      variant: "text",
                      rounded: "lg",
                      color: "medium-emphasis",
                      "aria-label": "删除记录",
                      loading: Boolean(actingApprovalIds.value[req.id]),
                      onClick: ($event) => handleApprovalAction(req, "delete")
                    }, null, 8, ["icon", "loading", "onClick"])
                  ], 64))
                ])
              ], 2);
            }), 128))
          ]))
        ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 3 }, [
          !loading.value && filteredUsers.value.length === 0 ? (openBlock(), createElementBlock("div", _hoisted_35, [
            createVNode(_component_v_icon, {
              icon: [unref(mdiAccountSearchOutline)],
              size: "38",
              class: "mb-2 text-medium-emphasis"
            }, null, 8, ["icon"]),
            createElementVNode("div", _hoisted_36, toDisplayString(keyword.value || statusFilter.value !== "all" ? "未找到匹配的用户" : "暂无 Emby 用户"), 1),
            createElementVNode("div", _hoisted_37, toDisplayString(keyword.value || statusFilter.value !== "all" ? "可尝试调整筛选条件或清空搜索词" : "点击右上角「新建账号」创建首个媒体库用户"), 1),
            !keyword.value && statusFilter.value === "all" ? (openBlock(), createBlock(_component_v_btn, {
              key: 0,
              size: "small",
              color: "primary",
              variant: "tonal",
              rounded: "lg",
              "prepend-icon": [unref(mdiAccountPlusOutline)],
              disabled: servers.value.length === 0 || !manageEmby.value,
              onClick: openCreateDialog
            }, {
              default: withCtx(() => [..._cache[83] || (_cache[83] = [
                createTextVNode(" 新建账号 ", -1)
              ])]),
              _: 1
            }, 8, ["prepend-icon", "disabled"])) : (openBlock(), createBlock(_component_v_btn, {
              key: 1,
              size: "small",
              variant: "tonal",
              rounded: "lg",
              onClick: _cache[5] || (_cache[5] = ($event) => {
                keyword.value = "";
                statusFilter.value = "all";
              })
            }, {
              default: withCtx(() => [..._cache[84] || (_cache[84] = [
                createTextVNode(" 重置筛选 ", -1)
              ])]),
              _: 1
            }))
          ])) : (openBlock(), createElementBlock("div", _hoisted_38, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(filteredUsers.value, (user) => {
              return openBlock(), createElementBlock("article", {
                key: user.username,
                class: normalizeClass(["emby-card", `emby-card--${user.access_status}`])
              }, [
                createElementVNode("div", _hoisted_39, [
                  createElementVNode("div", _hoisted_40, toDisplayString(user.username.slice(0, 1).toUpperCase()), 1),
                  createElementVNode("div", _hoisted_41, [
                    createElementVNode("div", _hoisted_42, [
                      createElementVNode("span", {
                        class: "emby-card__name",
                        title: user.username
                      }, toDisplayString(user.username), 9, _hoisted_43),
                      user.emby_is_admin ? (openBlock(), createBlock(_component_v_icon, {
                        key: 0,
                        icon: [unref(mdiCrownOutline)],
                        color: "warning",
                        size: "15",
                        title: "Emby 管理员"
                      }, null, 8, ["icon"])) : createCommentVNode("", true),
                      user.in_whitelist ? (openBlock(), createElementBlock("span", _hoisted_44, "白名单")) : createCommentVNode("", true),
                      user.in_blacklist ? (openBlock(), createElementBlock("span", _hoisted_45, "黑名单")) : createCommentVNode("", true),
                      user.in_approval_bypass ? (openBlock(), createElementBlock("span", _hoisted_46, "免审")) : createCommentVNode("", true),
                      user.registered_in_cc ? (openBlock(), createElementBlock("span", _hoisted_47, "CC")) : createCommentVNode("", true),
                      user.pending_sub_count && user.pending_sub_count > 0 ? (openBlock(), createElementBlock("button", {
                        key: 5,
                        type: "button",
                        class: "emby-chip is-warning emby-chip--clickable",
                        onClick: ($event) => jumpToUserApprovals(user.username)
                      }, " 待审 " + toDisplayString(user.pending_sub_count), 9, _hoisted_48)) : createCommentVNode("", true)
                    ]),
                    createElementVNode("div", {
                      class: "emby-card__meta",
                      title: userMetaSummary(user)
                    }, toDisplayString(userMetaSummary(user)), 9, _hoisted_49)
                  ]),
                  createElementVNode("span", {
                    class: normalizeClass(["emby-status", `is-${user.access_status}`]),
                    title: user.access_reason
                  }, [
                    _cache[85] || (_cache[85] = createElementVNode("i", null, null, -1)),
                    createTextVNode(toDisplayString(statusLabel(user.access_status)), 1)
                  ], 10, _hoisted_50)
                ]),
                createElementVNode("div", _hoisted_51, [
                  createElementVNode("button", {
                    type: "button",
                    class: "emby-card__subs",
                    onClick: ($event) => openUserSubscribes(user)
                  }, [
                    createVNode(_component_v_icon, {
                      icon: [unref(mdiMovieOpenOutline)],
                      size: "14"
                    }, null, 8, ["icon"]),
                    createElementVNode("span", null, [
                      _cache[86] || (_cache[86] = createTextVNode("电影 ", -1)),
                      createElementVNode("b", null, toDisplayString(user.movie_sub_count), 1)
                    ]),
                    _cache[88] || (_cache[88] = createElementVNode("span", { class: "emby-dot" }, "·", -1)),
                    createElementVNode("span", null, [
                      _cache[87] || (_cache[87] = createTextVNode("剧集 ", -1)),
                      createElementVNode("b", null, toDisplayString(user.tv_sub_count), 1)
                    ]),
                    createVNode(_component_v_icon, {
                      icon: [unref(mdiChevronRight)],
                      size: "15",
                      class: "ms-auto text-disabled"
                    }, null, 8, ["icon"])
                  ], 8, _hoisted_52),
                  createElementVNode("div", {
                    class: "emby-card__active",
                    title: user.last_activity_date || user.last_login_date || ""
                  }, [
                    createVNode(_component_v_icon, {
                      icon: [unref(mdiClockOutline)],
                      size: "13"
                    }, null, 8, ["icon"]),
                    createElementVNode("span", null, toDisplayString(formatCompactTime(user.last_activity_date || user.last_login_date)), 1)
                  ], 8, _hoisted_53)
                ]),
                createElementVNode("div", _hoisted_54, [
                  user.emby_servers.length > 0 ? (openBlock(), createBlock(_component_v_btn, {
                    key: 0,
                    size: "x-small",
                    color: "primary",
                    variant: "tonal",
                    rounded: "lg",
                    class: "px-3",
                    "prepend-icon": [unref(mdiAccountEditOutline)],
                    onClick: ($event) => openEditDialog(user)
                  }, {
                    default: withCtx(() => [..._cache[89] || (_cache[89] = [
                      createTextVNode(" 编辑 ", -1)
                    ])]),
                    _: 1
                  }, 8, ["prepend-icon", "onClick"])) : createCommentVNode("", true),
                  createVNode(_component_v_btn, {
                    size: "x-small",
                    color: user.is_active ? "warning" : "success",
                    variant: "tonal",
                    rounded: "lg",
                    class: "px-3",
                    "prepend-icon": user.is_active ? [unref(mdiAccountCancelOutline)] : [unref(mdiAccountCheckOutline)],
                    disabled: !manageCc.value || !user.registered_in_cc,
                    onClick: ($event) => toggleUserActive(user)
                  }, {
                    default: withCtx(() => [
                      createTextVNode(toDisplayString(user.is_active ? "禁登 CC" : "允许 CC"), 1)
                    ]),
                    _: 2
                  }, 1032, ["color", "prepend-icon", "disabled", "onClick"]),
                  createVNode(_component_v_spacer),
                  createVNode(_component_v_menu, {
                    location: "bottom end",
                    "close-on-content-click": ""
                  }, {
                    activator: withCtx(({ props: menuProps }) => [
                      createVNode(_component_v_btn, mergeProps({ ref_for: true }, menuProps, {
                        icon: [unref(mdiDotsHorizontal)],
                        variant: "text",
                        size: "x-small",
                        rounded: "lg",
                        "aria-label": "更多操作"
                      }), null, 16, ["icon"])
                    ]),
                    default: withCtx(() => [
                      createVNode(_component_v_list, {
                        density: "compact",
                        rounded: "lg",
                        class: "py-1 emby-menu-list"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_v_list_item, {
                            "prepend-icon": [unref(mdiPlaylistCheck)],
                            onClick: ($event) => updateAccessList(user, "whitelist", user.in_whitelist ? "remove" : "add")
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_v_list_item_title, null, {
                                default: withCtx(() => [
                                  createTextVNode(toDisplayString(user.in_whitelist ? "移出白名单" : "加入白名单"), 1)
                                ]),
                                _: 2
                              }, 1024)
                            ]),
                            _: 2
                          }, 1032, ["prepend-icon", "onClick"]),
                          createVNode(_component_v_list_item, {
                            "prepend-icon": [unref(mdiAccountCancelOutline)],
                            onClick: ($event) => updateAccessList(user, "blacklist", user.in_blacklist ? "remove" : "add")
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_v_list_item_title, null, {
                                default: withCtx(() => [
                                  createTextVNode(toDisplayString(user.in_blacklist ? "移出黑名单" : "加入黑名单"), 1)
                                ]),
                                _: 2
                              }, 1024)
                            ]),
                            _: 2
                          }, 1032, ["prepend-icon", "onClick"]),
                          createVNode(_component_v_list_item, {
                            "prepend-icon": [unref(mdiCheckDecagramOutline)],
                            onClick: ($event) => updateAccessList(user, "approval_bypass", user.in_approval_bypass ? "remove" : "add")
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_v_list_item_title, null, {
                                default: withCtx(() => [
                                  createTextVNode(toDisplayString(user.in_approval_bypass ? "取消订阅免审" : "设为订阅免审"), 1)
                                ]),
                                _: 2
                              }, 1024)
                            ]),
                            _: 2
                          }, 1032, ["prepend-icon", "onClick"]),
                          createVNode(_component_v_list_item, {
                            "prepend-icon": [unref(mdiFormatListBulleted)],
                            onClick: ($event) => openUserSubscribes(user)
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_v_list_item_title, null, {
                                default: withCtx(() => [
                                  createTextVNode("查看订阅明细 (" + toDisplayString(user.total_sub_count) + ")", 1)
                                ]),
                                _: 2
                              }, 1024)
                            ]),
                            _: 2
                          }, 1032, ["prepend-icon", "onClick"]),
                          createVNode(_component_v_divider, { class: "my-1" }),
                          createVNode(_component_v_list_item, {
                            class: "text-error",
                            "prepend-icon": [unref(mdiDeleteOutline)],
                            onClick: ($event) => openDeleteUserDialog(user)
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_v_list_item_title, null, {
                                default: withCtx(() => [..._cache[90] || (_cache[90] = [
                                  createTextVNode("删除账号 / 清理订阅", -1)
                                ])]),
                                _: 1
                              })
                            ]),
                            _: 1
                          }, 8, ["prepend-icon", "onClick"])
                        ]),
                        _: 2
                      }, 1024)
                    ]),
                    _: 2
                  }, 1024)
                ])
              ], 2);
            }), 128))
          ]))
        ], 64)),
        createVNode(_component_v_dialog, {
          modelValue: createDialog.value,
          "onUpdate:modelValue": _cache[26] || (_cache[26] = ($event) => createDialog.value = $event),
          persistent: creatingUser.value,
          "max-width": "600",
          scrollable: ""
        }, {
          default: withCtx(() => [
            createVNode(_component_v_card, { class: "emby-dialog" }, {
              default: withCtx(() => [
                createVNode(_component_v_card_title, { class: "emby-dialog__header" }, {
                  default: withCtx(() => [
                    createElementVNode("span", _hoisted_55, [
                      createVNode(_component_v_icon, {
                        icon: [unref(mdiAccountPlusOutline)],
                        size: "20",
                        color: "primary"
                      }, null, 8, ["icon"]),
                      _cache[91] || (_cache[91] = createElementVNode("span", null, "新建 Emby 账号", -1))
                    ]),
                    createVNode(_component_v_btn, {
                      icon: [unref(mdiClose)],
                      variant: "text",
                      size: "small",
                      rounded: "lg",
                      disabled: creatingUser.value,
                      onClick: _cache[6] || (_cache[6] = ($event) => createDialog.value = false)
                    }, null, 8, ["icon", "disabled"])
                  ]),
                  _: 1
                }),
                !createdCredential.value ? (openBlock(), createBlock(_component_v_card_text, {
                  key: 0,
                  class: "emby-dialog__body"
                }, {
                  default: withCtx(() => [
                    servers.value.length > 1 ? (openBlock(), createBlock(_component_v_select, {
                      key: 0,
                      modelValue: createForm.server,
                      "onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => createForm.server = $event),
                      items: servers.value.map((s) => s.name),
                      label: "目标 Emby 服务器",
                      variant: "outlined",
                      density: "compact",
                      "hide-details": ""
                    }, null, 8, ["modelValue", "items"])) : createCommentVNode("", true),
                    createElementVNode("div", _hoisted_56, [
                      createElementVNode("div", _hoisted_57, [
                        createVNode(_component_v_text_field, {
                          modelValue: createForm.username,
                          "onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => createForm.username = $event),
                          label: "用户名 *",
                          placeholder: "例如：alice",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      createElementVNode("div", _hoisted_58, [
                        createVNode(_component_v_text_field, {
                          modelValue: createForm.password,
                          "onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => createForm.password = $event),
                          autocomplete: "new-password",
                          type: showCreatePassword.value ? "text" : "password",
                          label: "初始密码（留空随机生成）",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          "append-inner-icon": showCreatePassword.value ? [unref(mdiEyeOffOutline)] : [unref(mdiEyeOutline)],
                          "onClick:appendInner": _cache[10] || (_cache[10] = ($event) => showCreatePassword.value = !showCreatePassword.value)
                        }, null, 8, ["modelValue", "type", "append-inner-icon"])
                      ])
                    ]),
                    createVNode(_component_v_select, {
                      modelValue: createForm.copy_from_user_id,
                      "onUpdate:modelValue": _cache[11] || (_cache[11] = ($event) => createForm.copy_from_user_id = $event),
                      items: [{ id: "", name: "自定义权限配置" }, ...createTemplateUsers.value],
                      "item-title": "name",
                      "item-value": "id",
                      label: "复制现有用户权限（可选）",
                      variant: "outlined",
                      density: "compact",
                      "hide-details": ""
                    }, null, 8, ["modelValue", "items"]),
                    !createForm.copy_from_user_id ? (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                      _cache[92] || (_cache[92] = createElementVNode("div", { class: "emby-dialog__subhead" }, "权限与媒体库授权", -1)),
                      createElementVNode("div", _hoisted_59, [
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: createForm.is_admin,
                            "onUpdate:modelValue": _cache[12] || (_cache[12] = ($event) => createForm.is_admin = $event),
                            color: "primary",
                            density: "compact",
                            label: "Emby 管理员",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: createForm.is_hidden,
                            "onUpdate:modelValue": _cache[13] || (_cache[13] = ($event) => createForm.is_hidden = $event),
                            color: "primary",
                            density: "compact",
                            label: "登录页隐藏",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: createForm.enable_remote_access,
                            "onUpdate:modelValue": _cache[14] || (_cache[14] = ($event) => createForm.enable_remote_access = $event),
                            color: "primary",
                            density: "compact",
                            label: "允许外网连接",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: createForm.enable_downloading,
                            "onUpdate:modelValue": _cache[15] || (_cache[15] = ($event) => createForm.enable_downloading = $event),
                            color: "primary",
                            density: "compact",
                            label: "允许下载媒体",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: createForm.enable_video_transcoding,
                            "onUpdate:modelValue": _cache[16] || (_cache[16] = ($event) => createForm.enable_video_transcoding = $event),
                            color: "primary",
                            density: "compact",
                            label: "允许视频转码",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: createForm.enable_audio_transcoding,
                            "onUpdate:modelValue": _cache[17] || (_cache[17] = ($event) => createForm.enable_audio_transcoding = $event),
                            color: "primary",
                            density: "compact",
                            label: "允许音频转码",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ])
                      ]),
                      createVNode(_component_v_text_field, {
                        modelValue: createForm.simultaneous_stream_limit,
                        "onUpdate:modelValue": _cache[18] || (_cache[18] = ($event) => createForm.simultaneous_stream_limit = $event),
                        modelModifiers: { number: true },
                        type: "number",
                        min: "0",
                        label: "最大并发播放流数（0 为不限）",
                        variant: "outlined",
                        density: "compact",
                        "hide-details": ""
                      }, null, 8, ["modelValue"]),
                      createVNode(_component_v_switch, {
                        modelValue: createForm.enable_all_folders,
                        "onUpdate:modelValue": _cache[19] || (_cache[19] = ($event) => createForm.enable_all_folders = $event),
                        color: "primary",
                        density: "compact",
                        label: "允许访问全部媒体库",
                        "hide-details": ""
                      }, null, 8, ["modelValue"]),
                      !createForm.enable_all_folders ? (openBlock(), createBlock(_component_v_card, {
                        key: 0,
                        variant: "outlined",
                        rounded: "lg",
                        class: "pa-3 emby-subcard"
                      }, {
                        default: withCtx(() => [
                          createServerFolders.value.length === 0 ? (openBlock(), createElementBlock("div", _hoisted_60, " 未读取到媒体库列表 ")) : (openBlock(), createElementBlock("div", _hoisted_61, [
                            (openBlock(true), createElementBlock(Fragment, null, renderList(createServerFolders.value, (folder) => {
                              return openBlock(), createElementBlock("div", {
                                key: folder.id,
                                class: "eum-folder"
                              }, [
                                createVNode(_component_v_checkbox, {
                                  modelValue: createForm.enabled_folders,
                                  "onUpdate:modelValue": _cache[20] || (_cache[20] = ($event) => createForm.enabled_folders = $event),
                                  value: folder.id,
                                  label: folder.name,
                                  density: "compact",
                                  "hide-details": ""
                                }, null, 8, ["modelValue", "value", "label"])
                              ]);
                            }), 128))
                          ]))
                        ]),
                        _: 1
                      })) : createCommentVNode("", true)
                    ], 64)) : createCommentVNode("", true),
                    createVNode(_component_v_checkbox, {
                      modelValue: createForm.add_to_whitelist,
                      "onUpdate:modelValue": _cache[21] || (_cache[21] = ($event) => createForm.add_to_whitelist = $event),
                      color: "primary",
                      density: "compact",
                      label: "同时加入准入白名单",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_v_checkbox, {
                      modelValue: createForm.add_to_approval_bypass,
                      "onUpdate:modelValue": _cache[22] || (_cache[22] = ($event) => createForm.add_to_approval_bypass = $event),
                      color: "primary",
                      density: "compact",
                      label: "同时加入订阅免审直通名单",
                      "hide-details": ""
                    }, null, 8, ["modelValue"])
                  ]),
                  _: 1
                })) : (openBlock(), createBlock(_component_v_card_text, {
                  key: 1,
                  class: "emby-dialog__body"
                }, {
                  default: withCtx(() => [
                    createVNode(_component_v_alert, {
                      type: "success",
                      variant: "tonal",
                      rounded: "lg",
                      icon: [unref(mdiCheckCircleOutline)]
                    }, {
                      default: withCtx(() => [
                        createElementVNode("div", _hoisted_62, "账号 " + toDisplayString(createdCredential.value.username) + " 创建成功", 1),
                        _cache[93] || (_cache[93] = createElementVNode("div", { class: "text-body-2 mb-3" }, "请复制并保存自动生成的初始密码：", -1)),
                        createVNode(_component_v_text_field, {
                          "model-value": createdCredential.value.password,
                          label: "初始密码",
                          readonly: "",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          "append-inner-icon": [unref(mdiContentCopy)],
                          "onClick:appendInner": _cache[23] || (_cache[23] = ($event) => {
                            var _a;
                            return copyPasswordText((_a = createdCredential.value) == null ? void 0 : _a.password);
                          })
                        }, null, 8, ["model-value", "append-inner-icon"])
                      ]),
                      _: 1
                    }, 8, ["icon"])
                  ]),
                  _: 1
                })),
                createVNode(_component_v_card_actions, { class: "emby-dialog__footer" }, {
                  default: withCtx(() => [
                    createVNode(_component_v_spacer),
                    !createdCredential.value ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
                      createVNode(_component_v_btn, {
                        variant: "text",
                        rounded: "lg",
                        disabled: creatingUser.value,
                        onClick: _cache[24] || (_cache[24] = ($event) => createDialog.value = false)
                      }, {
                        default: withCtx(() => [..._cache[94] || (_cache[94] = [
                          createTextVNode("取消", -1)
                        ])]),
                        _: 1
                      }, 8, ["disabled"]),
                      createVNode(_component_v_btn, {
                        color: "primary",
                        variant: "flat",
                        rounded: "lg",
                        class: "px-5",
                        loading: creatingUser.value,
                        onClick: submitCreateUser
                      }, {
                        default: withCtx(() => [..._cache[95] || (_cache[95] = [
                          createTextVNode(" 创建账号 ", -1)
                        ])]),
                        _: 1
                      }, 8, ["loading"])
                    ], 64)) : (openBlock(), createBlock(_component_v_btn, {
                      key: 1,
                      color: "primary",
                      variant: "flat",
                      rounded: "lg",
                      class: "px-5",
                      onClick: _cache[25] || (_cache[25] = ($event) => createDialog.value = false)
                    }, {
                      default: withCtx(() => [..._cache[96] || (_cache[96] = [
                        createTextVNode("完成", -1)
                      ])]),
                      _: 1
                    }))
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue", "persistent"]),
        createVNode(_component_v_dialog, {
          modelValue: editDialog.value,
          "onUpdate:modelValue": _cache[44] || (_cache[44] = ($event) => editDialog.value = $event),
          "max-width": "620",
          scrollable: ""
        }, {
          default: withCtx(() => [
            createVNode(_component_v_card, { class: "emby-dialog" }, {
              default: withCtx(() => [
                createVNode(_component_v_card_title, { class: "emby-dialog__header" }, {
                  default: withCtx(() => [
                    createElementVNode("span", _hoisted_63, [
                      createVNode(_component_v_icon, {
                        icon: [unref(mdiAccountEditOutline)],
                        size: "20",
                        color: "primary"
                      }, null, 8, ["icon"]),
                      createElementVNode("span", null, "编辑账号：" + toDisplayString(editForm.username), 1)
                    ]),
                    createVNode(_component_v_btn, {
                      icon: [unref(mdiClose)],
                      variant: "text",
                      size: "small",
                      rounded: "lg",
                      onClick: _cache[27] || (_cache[27] = ($event) => editDialog.value = false)
                    }, null, 8, ["icon"])
                  ]),
                  _: 1
                }),
                editLoading.value ? (openBlock(), createBlock(_component_v_progress_linear, {
                  key: 0,
                  indeterminate: "",
                  color: "primary"
                })) : createCommentVNode("", true),
                createVNode(_component_v_card_text, { class: "emby-dialog__body" }, {
                  default: withCtx(() => {
                    var _a;
                    return [
                      editTargetUser.value && editTargetUser.value.emby_servers.length > 1 ? (openBlock(), createBlock(_component_v_select, {
                        key: 0,
                        "model-value": editForm.server,
                        items: editTargetUser.value.emby_servers,
                        label: "Emby 服务器实例",
                        variant: "outlined",
                        density: "compact",
                        "hide-details": "",
                        "onUpdate:modelValue": onEditServerChange
                      }, null, 8, ["model-value", "items"])) : createCommentVNode("", true),
                      createVNode(_component_v_text_field, {
                        modelValue: editForm.new_username,
                        "onUpdate:modelValue": _cache[28] || (_cache[28] = ($event) => editForm.new_username = $event),
                        label: "Emby 用户名（改名不会重命名 CC 账号或转移订阅）",
                        variant: "outlined",
                        density: "compact",
                        "hide-details": ""
                      }, null, 8, ["modelValue"]),
                      createElementVNode("div", _hoisted_64, [
                        createElementVNode("div", _hoisted_65, [
                          createElementVNode("span", _hoisted_66, [
                            createVNode(_component_v_icon, {
                              icon: [unref(mdiKeyOutline)],
                              size: "17",
                              color: "primary"
                            }, null, 8, ["icon"]),
                            _cache[97] || (_cache[97] = createTextVNode(" 重置登录密码 ", -1))
                          ]),
                          createVNode(_component_v_switch, {
                            modelValue: editForm.change_password,
                            "onUpdate:modelValue": _cache[29] || (_cache[29] = ($event) => editForm.change_password = $event),
                            color: "primary",
                            density: "compact",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        editForm.change_password ? (openBlock(), createBlock(_component_v_text_field, {
                          key: 0,
                          modelValue: editForm.new_password,
                          "onUpdate:modelValue": _cache[30] || (_cache[30] = ($event) => editForm.new_password = $event),
                          autocomplete: "new-password",
                          type: showEditPassword.value ? "text" : "password",
                          label: "新密码（留空将清除密码改为免密）",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          class: "mt-2",
                          "append-inner-icon": showEditPassword.value ? [unref(mdiEyeOffOutline)] : [unref(mdiEyeOutline)],
                          "onClick:appendInner": _cache[31] || (_cache[31] = ($event) => showEditPassword.value = !showEditPassword.value)
                        }, null, 8, ["modelValue", "type", "append-inner-icon"])) : createCommentVNode("", true)
                      ]),
                      _cache[98] || (_cache[98] = createElementVNode("div", { class: "emby-dialog__subhead" }, "状态与权限", -1)),
                      createElementVNode("div", _hoisted_67, [
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: editForm.cc_is_active,
                            "onUpdate:modelValue": _cache[32] || (_cache[32] = ($event) => editForm.cc_is_active = $event),
                            disabled: !manageCc.value || !((_a = editTargetUser.value) == null ? void 0 : _a.registered_in_cc),
                            color: "primary",
                            density: "compact",
                            label: "允许登录 CC",
                            "hide-details": ""
                          }, null, 8, ["modelValue", "disabled"])
                        ]),
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: editForm.is_disabled,
                            "onUpdate:modelValue": _cache[33] || (_cache[33] = ($event) => editForm.is_disabled = $event),
                            color: "error",
                            density: "compact",
                            label: "Emby 禁用此号",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: editForm.is_admin,
                            "onUpdate:modelValue": _cache[34] || (_cache[34] = ($event) => editForm.is_admin = $event),
                            color: "primary",
                            density: "compact",
                            label: "Emby 管理员",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: editForm.is_hidden,
                            "onUpdate:modelValue": _cache[35] || (_cache[35] = ($event) => editForm.is_hidden = $event),
                            color: "primary",
                            density: "compact",
                            label: "登录页隐藏",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: editForm.enable_remote_access,
                            "onUpdate:modelValue": _cache[36] || (_cache[36] = ($event) => editForm.enable_remote_access = $event),
                            color: "primary",
                            density: "compact",
                            label: "允许外网连接",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: editForm.enable_downloading,
                            "onUpdate:modelValue": _cache[37] || (_cache[37] = ($event) => editForm.enable_downloading = $event),
                            color: "primary",
                            density: "compact",
                            label: "允许下载媒体",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: editForm.enable_video_transcoding,
                            "onUpdate:modelValue": _cache[38] || (_cache[38] = ($event) => editForm.enable_video_transcoding = $event),
                            color: "primary",
                            density: "compact",
                            label: "允许视频转码",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        createElementVNode("div", null, [
                          createVNode(_component_v_switch, {
                            modelValue: editForm.enable_audio_transcoding,
                            "onUpdate:modelValue": _cache[39] || (_cache[39] = ($event) => editForm.enable_audio_transcoding = $event),
                            color: "primary",
                            density: "compact",
                            label: "允许音频转码",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ])
                      ]),
                      createVNode(_component_v_text_field, {
                        modelValue: editForm.simultaneous_stream_limit,
                        "onUpdate:modelValue": _cache[40] || (_cache[40] = ($event) => editForm.simultaneous_stream_limit = $event),
                        modelModifiers: { number: true },
                        type: "number",
                        min: "0",
                        label: "最大并发播放流数（0 为不限）",
                        variant: "outlined",
                        density: "compact",
                        "hide-details": ""
                      }, null, 8, ["modelValue"]),
                      createVNode(_component_v_switch, {
                        modelValue: editForm.enable_all_folders,
                        "onUpdate:modelValue": _cache[41] || (_cache[41] = ($event) => editForm.enable_all_folders = $event),
                        color: "primary",
                        density: "compact",
                        label: "允许访问全部媒体库",
                        "hide-details": ""
                      }, null, 8, ["modelValue"]),
                      !editForm.enable_all_folders ? (openBlock(), createBlock(_component_v_card, {
                        key: 1,
                        variant: "outlined",
                        rounded: "lg",
                        class: "pa-3 emby-subcard"
                      }, {
                        default: withCtx(() => [
                          editServerFolders.value.length === 0 ? (openBlock(), createElementBlock("div", _hoisted_68, " 未读取到媒体库列表 ")) : (openBlock(), createElementBlock("div", _hoisted_69, [
                            (openBlock(true), createElementBlock(Fragment, null, renderList(editServerFolders.value, (folder) => {
                              return openBlock(), createElementBlock("div", {
                                key: folder.id,
                                class: "eum-folder"
                              }, [
                                createVNode(_component_v_checkbox, {
                                  modelValue: editForm.enabled_folders,
                                  "onUpdate:modelValue": _cache[42] || (_cache[42] = ($event) => editForm.enabled_folders = $event),
                                  value: folder.id,
                                  label: folder.name,
                                  density: "compact",
                                  "hide-details": ""
                                }, null, 8, ["modelValue", "value", "label"])
                              ]);
                            }), 128))
                          ]))
                        ]),
                        _: 1
                      })) : createCommentVNode("", true)
                    ];
                  }),
                  _: 1
                }),
                createVNode(_component_v_card_actions, { class: "emby-dialog__footer" }, {
                  default: withCtx(() => [
                    createVNode(_component_v_spacer),
                    createVNode(_component_v_btn, {
                      variant: "text",
                      rounded: "lg",
                      onClick: _cache[43] || (_cache[43] = ($event) => editDialog.value = false)
                    }, {
                      default: withCtx(() => [..._cache[99] || (_cache[99] = [
                        createTextVNode("取消", -1)
                      ])]),
                      _: 1
                    }),
                    createVNode(_component_v_btn, {
                      color: "primary",
                      variant: "flat",
                      rounded: "lg",
                      class: "px-5",
                      loading: savingEdit.value,
                      disabled: editLoading.value || !editForm.user_id || !manageEmby.value,
                      onClick: submitEditUser
                    }, {
                      default: withCtx(() => [..._cache[100] || (_cache[100] = [
                        createTextVNode(" 保存修改 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["loading", "disabled"])
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"]),
        createVNode(_component_v_dialog, {
          modelValue: settingsDialog.value,
          "onUpdate:modelValue": _cache[57] || (_cache[57] = ($event) => settingsDialog.value = $event),
          "max-width": "580",
          scrollable: ""
        }, {
          default: withCtx(() => [
            createVNode(_component_v_card, { class: "emby-dialog" }, {
              default: withCtx(() => [
                createVNode(_component_v_card_title, { class: "emby-dialog__header" }, {
                  default: withCtx(() => [
                    createElementVNode("span", _hoisted_70, [
                      createVNode(_component_v_icon, {
                        icon: [unref(mdiShieldLockOutline)],
                        size: "20",
                        color: "primary"
                      }, null, 8, ["icon"]),
                      _cache[101] || (_cache[101] = createElementVNode("span", null, "登录准入与订阅审批策略", -1))
                    ]),
                    createVNode(_component_v_btn, {
                      icon: [unref(mdiClose)],
                      variant: "text",
                      size: "small",
                      rounded: "lg",
                      onClick: _cache[45] || (_cache[45] = ($event) => settingsDialog.value = false)
                    }, null, 8, ["icon"])
                  ]),
                  _: 1
                }),
                createVNode(_component_v_card_text, { class: "emby-dialog__body" }, {
                  default: withCtx(() => [
                    _cache[103] || (_cache[103] = createElementVNode("div", { class: "emby-dialog__subhead" }, "1. 登录准入控制", -1)),
                    createVNode(_component_v_alert, {
                      type: "info",
                      variant: "tonal",
                      density: "compact",
                      rounded: "lg",
                      class: "text-caption"
                    }, {
                      default: withCtx(() => [..._cache[102] || (_cache[102] = [
                        createTextVNode(" 名单仅校验已绑定 CC 用户的 /emby_request 申请。CC 1.6.3 不支持 Emby 登录和原生订阅拦截。 ", -1)
                      ])]),
                      _: 1
                    }),
                    createVNode(_component_v_switch, {
                      modelValue: draft.value.enabled,
                      "onUpdate:modelValue": _cache[46] || (_cache[46] = ($event) => draft.value.enabled = $event),
                      color: "primary",
                      density: "compact",
                      label: "启用申请准入控制",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_v_switch, {
                      modelValue: draft.value.allow_emby_admin,
                      "onUpdate:modelValue": _cache[47] || (_cache[47] = ($event) => draft.value.allow_emby_admin = $event),
                      color: "primary",
                      density: "compact",
                      label: "允许 Emby 管理员提交申请",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_v_select, {
                      modelValue: draft.value.allow_mode,
                      "onUpdate:modelValue": _cache[48] || (_cache[48] = ($event) => draft.value.allow_mode = $event),
                      items: [
                        { title: "全部允许（未禁用账号均准入通过）", value: "all" },
                        { title: "白名单模式（仅白名单准入通过）", value: "whitelist" },
                        { title: "黑名单模式（拦截黑名单用户）", value: "blacklist" }
                      ],
                      "item-title": "title",
                      "item-value": "value",
                      label: "准入模式",
                      variant: "outlined",
                      density: "compact",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_v_select, {
                      modelValue: draft.value.allowed_servers,
                      "onUpdate:modelValue": _cache[49] || (_cache[49] = ($event) => draft.value.allowed_servers = $event),
                      items: servers.value.map((s) => s.name),
                      label: "限定 Emby 实例（留空为全部）",
                      variant: "outlined",
                      density: "compact",
                      multiple: "",
                      chips: "",
                      clearable: "",
                      "hide-details": ""
                    }, null, 8, ["modelValue", "items"]),
                    createVNode(_component_v_textarea, {
                      modelValue: whitelistInput.value,
                      "onUpdate:modelValue": _cache[50] || (_cache[50] = ($event) => whitelistInput.value = $event),
                      label: "白名单用户名（逗号或换行分隔）",
                      variant: "outlined",
                      rows: "2",
                      density: "compact",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_v_textarea, {
                      modelValue: blacklistInput.value,
                      "onUpdate:modelValue": _cache[51] || (_cache[51] = ($event) => blacklistInput.value = $event),
                      label: "黑名单用户名（逗号或换行分隔）",
                      variant: "outlined",
                      rows: "2",
                      density: "compact",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_v_divider, { class: "my-1" }),
                    _cache[104] || (_cache[104] = createElementVNode("div", { class: "emby-dialog__subhead" }, "2. 普通用户订阅审批", -1)),
                    createVNode(_component_v_switch, {
                      modelValue: draft.value.subscribe_approval_enabled,
                      "onUpdate:modelValue": _cache[52] || (_cache[52] = ($event) => draft.value.subscribe_approval_enabled = $event),
                      color: "primary",
                      density: "compact",
                      label: "审批普通用户的 /emby_request 申请",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_v_switch, {
                      modelValue: draft.value.approval_notify_telegram,
                      "onUpdate:modelValue": _cache[53] || (_cache[53] = ($event) => draft.value.approval_notify_telegram = $event),
                      color: "primary",
                      density: "compact",
                      label: "推送 Telegram 审批卡片（含通过并提交 CC / 标记手动入库 / 拒绝按钮）",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_v_text_field, {
                      modelValue: draft.value.approval_tg_chat_id,
                      "onUpdate:modelValue": _cache[54] || (_cache[54] = ($event) => draft.value.approval_tg_chat_id = $event),
                      label: "审批通知 Telegram Chat ID（可选，留空使用已绑定的管理员私聊）",
                      variant: "outlined",
                      density: "compact",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_v_textarea, {
                      modelValue: approvalBypassInput.value,
                      "onUpdate:modelValue": _cache[55] || (_cache[55] = ($event) => approvalBypassInput.value = $event),
                      label: "免审批直通用户名单（逗号或换行分隔，名单内用户订阅直接提交 CC）",
                      variant: "outlined",
                      rows: "2",
                      density: "compact",
                      "hide-details": ""
                    }, null, 8, ["modelValue"])
                  ]),
                  _: 1
                }),
                createVNode(_component_v_card_actions, { class: "emby-dialog__footer" }, {
                  default: withCtx(() => [
                    createVNode(_component_v_spacer),
                    createVNode(_component_v_btn, {
                      variant: "text",
                      rounded: "lg",
                      onClick: _cache[56] || (_cache[56] = ($event) => settingsDialog.value = false)
                    }, {
                      default: withCtx(() => [..._cache[105] || (_cache[105] = [
                        createTextVNode("取消", -1)
                      ])]),
                      _: 1
                    }),
                    createVNode(_component_v_btn, {
                      color: "primary",
                      variant: "flat",
                      rounded: "lg",
                      class: "px-5",
                      loading: savingConfig.value,
                      onClick: savePolicyConfig
                    }, {
                      default: withCtx(() => [..._cache[106] || (_cache[106] = [
                        createTextVNode(" 保存策略 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["loading"])
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"]),
        createVNode(_component_v_dialog, {
          modelValue: subDialog.value,
          "onUpdate:modelValue": _cache[59] || (_cache[59] = ($event) => subDialog.value = $event),
          "max-width": "600",
          scrollable: ""
        }, {
          default: withCtx(() => [
            createVNode(_component_v_card, { class: "emby-dialog" }, {
              default: withCtx(() => [
                createVNode(_component_v_card_title, { class: "emby-dialog__header" }, {
                  default: withCtx(() => [
                    createElementVNode("span", _hoisted_71, [
                      createVNode(_component_v_icon, {
                        icon: [unref(mdiPlaylistStar)],
                        size: "20",
                        color: "primary"
                      }, null, 8, ["icon"]),
                      createElementVNode("span", null, toDisplayString(subDialogUser.value) + " 的订阅 (" + toDisplayString(userSubscribes.value.length) + ")", 1)
                    ]),
                    createVNode(_component_v_btn, {
                      icon: [unref(mdiClose)],
                      variant: "text",
                      size: "small",
                      rounded: "lg",
                      onClick: _cache[58] || (_cache[58] = ($event) => subDialog.value = false)
                    }, null, 8, ["icon"])
                  ]),
                  _: 1
                }),
                createVNode(_component_v_card_text, { class: "pa-3" }, {
                  default: withCtx(() => [
                    subDialogLoading.value ? (openBlock(), createBlock(_component_v_progress_linear, {
                      key: 0,
                      indeterminate: "",
                      color: "primary",
                      class: "mb-2"
                    })) : userSubscribes.value.length === 0 ? (openBlock(), createElementBlock("div", _hoisted_72, " 该用户暂无订阅记录 ")) : (openBlock(), createBlock(_component_v_list, {
                      key: 2,
                      lines: "two",
                      density: "compact"
                    }, {
                      default: withCtx(() => [
                        (openBlock(true), createElementBlock(Fragment, null, renderList(userSubscribes.value, (sub) => {
                          return openBlock(), createBlock(_component_v_list_item, {
                            key: sub.id,
                            rounded: "lg"
                          }, {
                            prepend: withCtx(() => [
                              createVNode(_component_v_icon, {
                                icon: sub.type === "电影" ? [unref(mdiMovieOpenOutline)] : [unref(mdiTelevision)],
                                color: sub.type === "电影" ? "success" : "info"
                              }, null, 8, ["icon", "color"])
                            ]),
                            default: withCtx(() => [
                              createVNode(_component_v_list_item_title, { class: "font-weight-medium" }, {
                                default: withCtx(() => [
                                  createTextVNode(toDisplayString(sub.name) + " ", 1),
                                  sub.year ? (openBlock(), createElementBlock("span", _hoisted_73, "(" + toDisplayString(sub.year) + ")", 1)) : createCommentVNode("", true),
                                  sub.season ? (openBlock(), createElementBlock("span", _hoisted_74, toDisplayString(sub.season), 1)) : createCommentVNode("", true)
                                ]),
                                _: 2
                              }, 1024),
                              createVNode(_component_v_list_item_subtitle, null, {
                                default: withCtx(() => [
                                  createTextVNode(toDisplayString(sub.type) + " · 状态 " + toDisplayString(sub.state || "R") + " · " + toDisplayString(subscriptionDate(sub.date)), 1)
                                ]),
                                _: 2
                              }, 1024)
                            ]),
                            _: 2
                          }, 1024);
                        }), 128))
                      ]),
                      _: 1
                    }))
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"]),
        createVNode(_component_v_dialog, {
          modelValue: deleteDialog.value,
          "onUpdate:modelValue": _cache[65] || (_cache[65] = ($event) => deleteDialog.value = $event),
          "max-width": "460"
        }, {
          default: withCtx(() => [
            createVNode(_component_v_card, { class: "emby-dialog" }, {
              default: withCtx(() => [
                createVNode(_component_v_card_title, { class: "emby-dialog__header text-error" }, {
                  default: withCtx(() => {
                    var _a;
                    return [
                      createElementVNode("span", _hoisted_75, [
                        createVNode(_component_v_icon, {
                          icon: [unref(mdiAlertCircleOutline)],
                          size: "20",
                          color: "error"
                        }, null, 8, ["icon"]),
                        createElementVNode("span", null, "删除用户：" + toDisplayString((_a = deleteTargetUser.value) == null ? void 0 : _a.username), 1)
                      ]),
                      createVNode(_component_v_btn, {
                        icon: [unref(mdiClose)],
                        variant: "text",
                        size: "small",
                        rounded: "lg",
                        onClick: _cache[60] || (_cache[60] = ($event) => deleteDialog.value = false)
                      }, null, 8, ["icon"])
                    ];
                  }),
                  _: 1
                }),
                createVNode(_component_v_card_text, { class: "emby-dialog__body" }, {
                  default: withCtx(() => {
                    var _a, _b, _c;
                    return [
                      _cache[107] || (_cache[107] = createElementVNode("div", { class: "text-body-2 text-medium-emphasis" }, "勾选需要清理的范围：", -1)),
                      deleteTargetUser.value && deleteTargetUser.value.emby_servers.length > 0 ? (openBlock(), createBlock(_component_v_checkbox, {
                        key: 0,
                        modelValue: deleteFromEmby.value,
                        "onUpdate:modelValue": _cache[61] || (_cache[61] = ($event) => deleteFromEmby.value = $event),
                        disabled: !manageEmby.value,
                        color: "error",
                        density: "compact",
                        label: `从 Emby (${deleteTargetUser.value.emby_servers.join("、")}) 删除该账号`,
                        "hide-details": ""
                      }, null, 8, ["modelValue", "disabled", "label"])) : createCommentVNode("", true),
                      createVNode(_component_v_checkbox, {
                        modelValue: deleteCcUser.value,
                        "onUpdate:modelValue": _cache[62] || (_cache[62] = ($event) => deleteCcUser.value = $event),
                        disabled: !manageCc.value || !((_a = deleteTargetUser.value) == null ? void 0 : _a.registered_in_cc),
                        color: "error",
                        density: "compact",
                        label: "移除 CC 本地账号记录",
                        "hide-details": ""
                      }, null, 8, ["modelValue", "disabled"]),
                      createVNode(_component_v_checkbox, {
                        modelValue: deleteWithSubscribes.value,
                        "onUpdate:modelValue": _cache[63] || (_cache[63] = ($event) => deleteWithSubscribes.value = $event),
                        disabled: !manageCc.value || !((_b = deleteTargetUser.value) == null ? void 0 : _b.registered_in_cc),
                        color: "error",
                        density: "compact",
                        label: `清理名下全部影视订阅 (${((_c = deleteTargetUser.value) == null ? void 0 : _c.total_sub_count) || 0} 条)`,
                        "hide-details": ""
                      }, null, 8, ["modelValue", "disabled", "label"])
                    ];
                  }),
                  _: 1
                }),
                createVNode(_component_v_card_actions, { class: "emby-dialog__footer" }, {
                  default: withCtx(() => [
                    createVNode(_component_v_spacer),
                    createVNode(_component_v_btn, {
                      variant: "text",
                      rounded: "lg",
                      onClick: _cache[64] || (_cache[64] = ($event) => deleteDialog.value = false)
                    }, {
                      default: withCtx(() => [..._cache[108] || (_cache[108] = [
                        createTextVNode("取消", -1)
                      ])]),
                      _: 1
                    }),
                    createVNode(_component_v_btn, {
                      color: "error",
                      variant: "flat",
                      rounded: "lg",
                      class: "px-5",
                      loading: deletingUser.value,
                      onClick: confirmDeleteUser
                    }, {
                      default: withCtx(() => [..._cache[109] || (_cache[109] = [
                        createTextVNode(" 确认删除 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["loading"])
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"])
      ]);
    };
  }
});
const AppPage = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-75cb767b"]]);
const pluginId = "embyusermanager";
function install(sdk) {
  const { defineComponent: defineComponent2, h, provide, resolveComponent: resolveComponent2 } = sdk.vue;
  if (typeof document !== "undefined") {
    const styleId = "cc-embyusermanager-styles";
    const style = document.getElementById(styleId) || document.createElement("style");
    style.id = styleId;
    style.textContent = "[data-dashboard-tile=extensions] [data-extension-slot=\"dashboard.widget\"]:has(>.eum-dashboard){min-height:0;overflow-y:auto;scrollbar-width:thin}.eum-dashboard{--eum-track: rgba(var(--v-theme-on-surface), .085);--eum-muted: var(--app-text-secondary, rgba(var(--v-theme-on-surface), .7));--eum-stroke: var(--app-border-subtle, rgba(var(--v-theme-on-surface), .12));--eum-accent: var(--app-success-text, #199c84);container-type:inline-size;display:flex;flex-direction:column;gap:6px;min-width:0;min-height:226px;padding:10px 15px;box-sizing:border-box;border:1px solid var(--eum-stroke);border-radius:15px;color:var(--app-text, rgb(var(--v-theme-on-surface)));background:radial-gradient(ellipse at left top,#21c5aa14,transparent 64%),var(--app-surface, rgb(var(--v-theme-surface)));font-size:12px;font-variant-numeric:tabular-nums;line-height:1.35}:root[data-theme=glass] .eum-dashboard{background:radial-gradient(ellipse at left top,#21c5aa12,transparent 65%),var(--app-page-surface, rgb(22 23 25 / var(--app-glass-opacity,.68)));-webkit-backdrop-filter:blur(var(--app-glass-blur, 12px));backdrop-filter:blur(var(--app-glass-blur, 12px))}.eum-dashboard button,.eum-details-head button{cursor:pointer;color:inherit;font:inherit;border:none;border-radius:8px;background:none}.eum-dashboard button:is(:hover,:focus-visible),.eum-details-head button:hover{background-color:var(--eum-track, #8882)}.eum-dashboard button:focus-visible{outline:2px solid var(--eum-accent)}.eum-head,.eum-details-head{display:flex;align-items:center;gap:8px;font-size:14px}.eum-head strong{flex-shrink:0}.eum-mark,.eum-icon-button{display:grid;place-items:center;width:30px;height:30px;flex-shrink:0}.eum-mark{background:#26b99d22;color:var(--eum-accent);border-radius:9px}.eum-head .eum-icon-button{color:var(--eum-muted)}.eum-icon-button:disabled{opacity:.45;cursor:wait}.eum-status{min-width:0;margin-left:auto;font-size:11px;color:var(--eum-accent);white-space:nowrap;text-overflow:ellipsis;overflow:hidden}.eum-status:before{content:\"\";display:inline-block;height:6px;width:6px;margin:0 5px 1px 0;border-radius:50%;background:currentColor}.eum-dashboard :is(.eum-warn,.eum-attention){color:var(--app-warning-text, #db8d22)}.eum-breakdown{flex:1;display:grid;align-items:center;grid-template-columns:minmax(0,42fr) minmax(120px,58fr);gap:clamp(6px,4cqi,24px)}.eum-dashboard .eum-ring{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;aspect-ratio:1;width:min(100%,104px);margin-inline:auto;border-radius:50%;padding:0}.eum-ring svg{position:absolute;top:0;right:0;bottom:0;left:0;height:100%;width:100%;transform:rotate(-90deg)}.eum-ring strong{line-height:1.18;letter-spacing:-.03em}.eum-ring span{color:var(--eum-muted);font-size:11px}.eum-legend{display:grid;gap:2px}.eum-dashboard .eum-row{display:flex;align-items:center;gap:7px;width:100%;padding:6px}.eum-row i{width:8px;height:8px;border-radius:3px}.eum-row span{color:var(--eum-muted)}.eum-row strong{margin-inline-start:auto;font-size:14px}.eum-row svg{opacity:.46}.eum-metrics{display:grid;grid-template-columns:1.2fr 1fr 1fr;border-top:1px solid var(--eum-stroke);padding-top:7px}.eum-dashboard .eum-metric{display:grid;justify-content:center;grid-template-columns:auto auto;align-items:center;gap:3px 5px;min-width:0;padding:2px 0;font-size:11px}.eum-metric:not(.eum-attention) :is(svg,span){color:var(--eum-muted)}.eum-metric strong{grid-column:1/-1;font-size:17px;text-align:center}.eum-empty{display:grid;place-items:center;flex:1;color:var(--eum-muted)}.eum-dashboard .eum-retry{padding:8px 14px;background:var(--eum-track)}.eum-details-head{padding:10px 16px;justify-content:space-between;border-bottom:1px solid var(--app-border-subtle,#8883)}@container (min-width: 540px){.eum-dashboard .eum-breakdown{grid-template-columns:1fr 1.25fr}.eum-dashboard .eum-metrics{grid-template-columns:repeat(3,1fr)}.eum-dashboard .eum-metric{display:flex;gap:8px;padding-block:6px}.eum-dashboard .eum-legend{margin-right:8%}}@container (max-width: 265px){.eum-head,.eum-dashboard .eum-row{gap:4px}.eum-status:before,.eum-metric svg{display:none}.eum-metric span{grid-column:1/-1;text-align:center}.eum-head{font-size:12px}.eum-ring span{font-size:10px}}.eum-status-compact{display:none}@container (max-width: 285px){.eum-status-full{display:none}.eum-status-compact{display:inline}}@container (min-width: 800px){.eum-dashboard .eum-breakdown{width:min(100%,880px);grid-template-columns:1fr minmax(500px,2fr);margin-inline:auto}.eum-dashboard .eum-legend{display:flex;gap:12px;margin:0}.eum-dashboard .eum-row{min-width:146px;gap:6px;padding:12px 9px;white-space:nowrap;background:var(--eum-track)}.eum-dashboard .eum-row:hover{box-shadow:inset 0 0 0 1px var(--eum-stroke)}}@media(max-width:600px){.eum-details .v-card-text{padding:10px!important}}.emby-config[data-v-61712d60]{--eum-accent: #eb185e;--v-theme-primary: 235, 24, 94;flex:1;min-height:0;max-height:calc(100dvh - 48px);font-size:13.5px;display:flex;flex-direction:column;color:rgb(var(--v-theme-on-surface));background-color:rgb(var(--v-theme-surface))}.emby-config[data-v-61712d60] .v-field{border-radius:8px}.emby-config__header[data-v-61712d60]{position:sticky;top:0;z-index:3;display:flex;align-items:center;justify-content:space-between;min-height:50px;height:50px;padding:0 18px;background-color:rgb(var(--v-theme-surface));border-bottom:1px solid rgba(var(--v-theme-on-surface),.08)}.emby-config__title[data-v-61712d60]{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:600}.emby-config__body[data-v-61712d60]{min-height:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:12px;padding:16px 20px}.emby-config__section-label[data-v-61712d60]{color:rgb(var(--v-theme-primary));font-size:12.5px;font-weight:600;letter-spacing:.01em}.emby-settings-group[data-v-61712d60]{border:1px solid rgba(var(--v-theme-on-surface),.085);border-radius:10px;background:rgba(var(--v-theme-on-surface),.02);overflow:hidden;flex-shrink:0}.emby-settings-row[data-v-61712d60]{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:11px 14px}.emby-settings-row+.emby-settings-row[data-v-61712d60]{border-top:1px solid rgba(var(--v-theme-on-surface),.065)}.emby-settings-row__meta[data-v-61712d60]{min-width:0;flex:1 1 auto}.emby-settings-row__title[data-v-61712d60]{font-size:13.5px;font-weight:500;line-height:1.35}.emby-settings-row__desc[data-v-61712d60]{margin-top:2px;color:rgba(var(--v-theme-on-surface),.56);font-size:12px;line-height:1.4}.emby-config__footer[data-v-61712d60]{flex-shrink:0;position:sticky;bottom:0;z-index:3;display:flex;align-items:center;gap:8px;padding:10px 18px 12px;background-color:rgb(var(--v-theme-surface));border-top:1px solid rgba(var(--v-theme-on-surface),.08)}.emby-settings-row[data-v-61712d60] .v-switch{flex:0 0 auto}.emby-config__body[data-v-61712d60]>.v-input{flex:0 0 auto}.emby-config[data-v-61712d60] .v-field__input,.emby-config[data-v-61712d60] .v-field-label{font-size:13px}.emby-config[data-v-61712d60] .v-text-field:not(.v-textarea) .v-field{--v-input-control-height: 32px;--v-field-input-padding-top: 4px;--v-field-input-padding-bottom: 4px}.emby-config[data-v-61712d60] .v-field:not(.v-field--focused) .v-field__outline{opacity:.36}.emby-config[data-v-61712d60] .v-field-label{opacity:.93}.emby-config[data-v-61712d60] .text-primary{color:var(--eum-accent)!important}.emby-config[data-v-61712d60] .bg-primary{background:var(--eum-accent)!important;color:#fff!important}.emby-settings-row[data-v-61712d60] .v-switch__track{height:16px;min-width:28px;background:#393c45;opacity:1}.emby-settings-row[data-v-61712d60] .v-selection-control--dirty .v-switch__track{background:var(--eum-accent)!important}.emby-settings-row[data-v-61712d60] .v-switch__thumb{height:12px;width:12px;background:#fff;transform:none}.emby-settings-row[data-v-61712d60] .v-switch .v-selection-control__input{transform:translate(-6px)}.emby-settings-row[data-v-61712d60] .v-switch .v-selection-control--dirty .v-selection-control__input{transform:translate(6px)}.emby-settings-row[data-v-61712d60] .v-switch .v-selection-control{min-height:36px}.v-theme--dark .emby-config{--v-theme-surface: 24, 25, 29}.v-theme--dark .emby-config .v-field{background:#111216!important}.emby-config[data-v-61712d60] .v-textarea .v-field{--v-textarea-control-height: 54px}.emby-config[data-v-61712d60] .v-field{background:rgba(var(--v-theme-on-surface),.025)}.emby-config[data-v-61712d60] .v-btn{text-transform:none;letter-spacing:normal}@media(max-width:600px){.emby-config[data-v-61712d60]{max-height:100dvh}.emby-settings-row[data-v-61712d60]{padding-inline:12px 18px}.emby-config__header[data-v-61712d60],.emby-config__footer[data-v-61712d60]{padding-inline:10px;gap:2px}.emby-config__body[data-v-61712d60]{padding:12px}.emby-config__title[data-v-61712d60]{gap:4px;font-size:14px}.emby-config__footer[data-v-61712d60] .v-btn{min-width:46px;padding-inline:8px}}.standard-config-dialog:has(.plugin-config-form .emby-config){border-radius:14px}.standard-config-dialog:has(.plugin-config-form .emby-config)>:is(.standard-config-dialog-header,.v-divider,.standard-config-dialog-actions){display:none!important}.standard-config-dialog:has(.plugin-config-form .emby-config)>.standard-config-dialog-content{padding:0!important;display:flex;flex-direction:column;overflow:hidden}.plugin-config-form:has(.emby-config){display:flex!important;flex-direction:column;min-height:0;flex:1}.eum-row[data-v-75cb767b]{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.eum-row>div[data-v-75cb767b]{grid-column:span 3}.eum-row>.eum-folder[data-v-75cb767b]{grid-column:span 2}@media(max-width:599px){.eum-row>.eum-wide[data-v-75cb767b]{grid-column:span 6}.eum-row>.eum-folder[data-v-75cb767b]{grid-column:span 3}}.emby-page[data-v-75cb767b]{width:100%;max-width:none;margin:0;padding:2px 0 16px;color:rgba(var(--v-theme-on-surface),var(--v-high-emphasis-opacity))}.emby-page[data-v-75cb767b] .v-field{border-radius:8px}.emby-topbar[data-v-75cb767b]{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}.emby-topbar__left[data-v-75cb767b]{display:flex;align-items:center;gap:10px;min-width:0}.emby-topbar__icon[data-v-75cb767b]{display:grid;place-items:center;width:36px;height:36px;flex-shrink:0;border-radius:8px;border:1px solid rgba(var(--v-theme-primary),.16);background:rgba(var(--v-theme-primary),.1);color:rgb(var(--v-theme-primary))}.emby-topbar__title-row[data-v-75cb767b]{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.emby-topbar h2[data-v-75cb767b]{margin:0;font-size:18px;font-weight:700;line-height:1.25}.emby-tag[data-v-75cb767b]{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border:1px solid rgba(var(--v-theme-on-surface),.08);border-radius:999px;background:rgb(var(--v-theme-surface));color:rgba(var(--v-theme-on-surface),.72);font-size:11.5px;font-weight:500}.emby-tag--clickable[data-v-75cb767b]{cursor:pointer;transition:border-color .15s ease}.emby-tag--clickable[data-v-75cb767b]:hover{border-color:rgba(var(--v-theme-on-surface),.16)}.emby-tag.is-active[data-v-75cb767b]{border-color:rgba(var(--v-theme-success),.24);background:rgba(var(--v-theme-success),.09);color:rgb(var(--v-theme-success))}.emby-topbar__actions[data-v-75cb767b]{display:flex;align-items:center;gap:8px}.emby-toolbar[data-v-75cb767b]{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}.emby-toolbar__left[data-v-75cb767b]{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.emby-pills[data-v-75cb767b]{display:inline-flex;flex-wrap:wrap;align-items:center;gap:2px;padding:3px;border-radius:9px;background:rgba(var(--v-theme-on-surface),.04);border:1px solid rgba(var(--v-theme-on-surface),.08)}.emby-pill[data-v-75cb767b]{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border:1px solid transparent;border-radius:6px;background:transparent;color:rgba(var(--v-theme-on-surface),.64);font-size:12.5px;font-weight:500;line-height:1.35;cursor:pointer;transition:color .15s ease,background-color .15s ease,border-color .15s ease}.emby-pill strong[data-v-75cb767b]{padding:0 5px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.06);color:rgba(var(--v-theme-on-surface),.66);font-size:11px;font-weight:600;line-height:1.45;font-variant-numeric:tabular-nums}.emby-pill[data-v-75cb767b]:hover{color:rgba(var(--v-theme-on-surface),.88);background:rgba(var(--v-theme-on-surface),.03)}.emby-pill.is-active[data-v-75cb767b]{border-color:rgba(var(--v-theme-on-surface),.1);background:rgb(var(--v-theme-surface));color:rgba(var(--v-theme-on-surface),var(--v-high-emphasis-opacity));font-weight:600}.emby-pill.is-active strong[data-v-75cb767b]{background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary))}.emby-sub-counter[data-v-75cb767b]{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border:1px solid rgba(var(--v-theme-on-surface),.08);border-radius:999px;background:rgba(var(--v-theme-on-surface),.03);color:rgba(var(--v-theme-on-surface),.76);font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}.emby-sub-counter[data-v-75cb767b] .v-icon{color:rgb(var(--v-theme-warning))}.emby-search[data-v-75cb767b]{width:240px;max-width:100%;flex:0 1 240px}.emby-empty[data-v-75cb767b]{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:44px 20px;border:1px solid rgba(var(--v-theme-on-surface),.08);border-radius:12px;background:rgb(var(--v-theme-surface));text-align:center;transition:border-color .16s ease}.emby-empty[data-v-75cb767b]:hover{border-color:rgba(var(--v-theme-on-surface),.16)}.emby-grid[data-v-75cb767b]{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(296px,100%),1fr));gap:12px}.emby-card[data-v-75cb767b]{display:flex;flex-direction:column;padding:14px 15px 12px;border:1px solid rgba(var(--v-theme-on-surface),.08);border-radius:12px;background:rgb(var(--v-theme-surface));box-shadow:none;gap:11px;transition:border-color .16s ease}.emby-card[data-v-75cb767b]:hover{border-color:rgba(var(--v-theme-on-surface),.16);box-shadow:none}.emby-card--disabled[data-v-75cb767b]{opacity:.78}.emby-card__head[data-v-75cb767b]{display:flex;align-items:flex-start;gap:10px}.emby-card__avatar[data-v-75cb767b]{display:grid;place-items:center;width:36px;height:36px;flex-shrink:0;border-radius:8px;background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary));font-size:14px;font-weight:700}.emby-card__identity[data-v-75cb767b]{flex:1;min-width:0}.emby-card__name-line[data-v-75cb767b]{display:flex;flex-wrap:wrap;align-items:center;gap:5px}.emby-card__name[data-v-75cb767b]{overflow:hidden;font-size:14.5px;font-weight:700;line-height:1.3;max-width:140px;text-overflow:ellipsis;white-space:nowrap}.emby-chip[data-v-75cb767b]{padding:1px 6px;border-radius:5px;font-size:10.5px;font-weight:600;line-height:1.4}.emby-chip.is-success[data-v-75cb767b]{background:rgba(var(--v-theme-success),.12);color:rgb(var(--v-theme-success))}.emby-chip.is-error[data-v-75cb767b]{background:rgba(var(--v-theme-error),.12);color:rgb(var(--v-theme-error))}.emby-chip.is-info[data-v-75cb767b]{background:rgba(var(--v-theme-info),.12);color:rgb(var(--v-theme-info))}.emby-card__meta[data-v-75cb767b]{overflow:hidden;margin-top:2px;color:rgba(var(--v-theme-on-surface),.58);font-size:12px;text-overflow:ellipsis;white-space:nowrap}.emby-status[data-v-75cb767b]{display:inline-flex;flex-shrink:0;align-items:center;gap:5px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600}.emby-status i[data-v-75cb767b]{width:6px;height:6px;border-radius:50%;background:currentColor}.emby-status.is-allowed[data-v-75cb767b]{background:rgba(var(--v-theme-success),.12);color:rgb(var(--v-theme-success))}.emby-status.is-blocked[data-v-75cb767b]{background:rgba(var(--v-theme-warning),.13);color:rgb(var(--v-theme-warning))}.emby-status.is-disabled[data-v-75cb767b]{background:rgba(var(--v-theme-error),.12);color:rgb(var(--v-theme-error))}.emby-card__stats[data-v-75cb767b]{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border:1px solid rgba(var(--v-theme-on-surface),.06);border-radius:8px;background:rgba(var(--v-theme-on-surface),.03)}.emby-card__subs[data-v-75cb767b]{display:inline-flex;flex:1;align-items:center;gap:5px;border:none;background:transparent;color:rgba(var(--v-theme-on-surface),.82);font-size:12px;cursor:pointer;padding:0;text-align:left}.emby-card__subs[data-v-75cb767b]:hover{color:rgb(var(--v-theme-primary))}.emby-card__subs b[data-v-75cb767b]{font-variant-numeric:tabular-nums}.emby-dot[data-v-75cb767b]{opacity:.45}.emby-card__active[data-v-75cb767b]{display:inline-flex;flex-shrink:0;align-items:center;gap:4px;color:rgba(var(--v-theme-on-surface),.54);font-size:11.5px;font-variant-numeric:tabular-nums}.emby-card__footer[data-v-75cb767b]{display:flex;align-items:center;gap:6px;padding-top:2px}.emby-menu-list[data-v-75cb767b]{border:1px solid rgba(var(--v-theme-on-surface),.08);box-shadow:none!important}.emby-tag.is-warning[data-v-75cb767b]{border-color:rgba(var(--v-theme-warning),.3);background:rgba(var(--v-theme-warning),.12);color:rgb(var(--v-theme-warning))}.emby-toolbar__right[data-v-75cb767b]{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.emby-pill strong.is-alert[data-v-75cb767b]{background:rgba(var(--v-theme-warning),.16);color:rgb(var(--v-theme-warning))}.emby-chip.is-primary[data-v-75cb767b]{background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary))}.emby-chip.is-warning[data-v-75cb767b]{background:rgba(var(--v-theme-warning),.14);color:rgb(var(--v-theme-warning))}.emby-chip.is-neutral[data-v-75cb767b]{background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.75)}.emby-chip--clickable[data-v-75cb767b]{border:none;cursor:pointer}.emby-approval-list[data-v-75cb767b]{display:flex;flex-direction:column;gap:10px}.emby-approval-card[data-v-75cb767b]{display:flex;align-items:center;gap:14px;padding:12px 15px;border:1px solid rgba(var(--v-theme-on-surface),.08);border-radius:12px;background:rgb(var(--v-theme-surface));transition:border-color .16s ease}.emby-approval-card[data-v-75cb767b]:hover{border-color:rgba(var(--v-theme-on-surface),.16)}.emby-approval-card.is-pending[data-v-75cb767b]{border-color:rgba(var(--v-theme-primary),.22)}.emby-approval-card__poster[data-v-75cb767b]{width:56px;height:82px;flex-shrink:0;border-radius:7px;overflow:hidden;border:1px solid rgba(var(--v-theme-on-surface),.08);background:rgba(var(--v-theme-on-surface),.04)}.emby-approval-card__poster img[data-v-75cb767b]{width:100%;height:100%;object-fit:cover;display:block}.emby-approval-card__poster-fallback[data-v-75cb767b]{width:100%;height:100%;display:grid;place-items:center;color:rgba(var(--v-theme-on-surface),.36)}.emby-approval-card__main[data-v-75cb767b]{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:5px}.emby-approval-card__title-row[data-v-75cb767b]{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.emby-approval-card__title[data-v-75cb767b]{font-size:15px;font-weight:700;line-height:1.3}.emby-approval-card__year[data-v-75cb767b]{color:rgba(var(--v-theme-on-surface),.56);font-size:13px}.emby-approval-card__vote[data-v-75cb767b]{display:inline-flex;align-items:center;gap:2px;font-size:12px;font-weight:600;color:rgb(var(--v-theme-warning));font-variant-numeric:tabular-nums}.emby-approval-card__meta[data-v-75cb767b]{display:flex;flex-wrap:wrap;align-items:center;gap:5px;color:rgba(var(--v-theme-on-surface),.62);font-size:12px}.emby-approval-card__meta b[data-v-75cb767b]{color:rgba(var(--v-theme-on-surface),.88)}.emby-approval-card__overview[data-v-75cb767b]{color:rgba(var(--v-theme-on-surface),.68);font-size:12.5px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.emby-approval-card__actions[data-v-75cb767b]{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px;flex-shrink:0}.emby-approval-badge[data-v-75cb767b]{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600}.emby-approval-badge.is-approved[data-v-75cb767b]{background:rgba(var(--v-theme-success),.12);color:rgb(var(--v-theme-success))}.emby-approval-badge.is-manual[data-v-75cb767b]{background:rgba(var(--v-theme-info),.12);color:rgb(var(--v-theme-info))}.emby-approval-badge.is-rejected[data-v-75cb767b]{background:rgba(var(--v-theme-error),.12);color:rgb(var(--v-theme-error))}.emby-dialog[data-v-75cb767b]{border-radius:14px!important;border:1px solid rgba(var(--v-theme-on-surface),.08);background:rgb(var(--v-theme-surface));box-shadow:none!important;overflow:hidden}.emby-dialog[data-v-75cb767b] .v-field{border-radius:8px}.emby-dialog__header[data-v-75cb767b]{display:flex;align-items:center;justify-content:space-between;min-height:50px;height:50px;padding:0 18px;font-size:15px;font-weight:600;border-bottom:1px solid rgba(var(--v-theme-on-surface),.08)}.emby-dialog__body[data-v-75cb767b]{display:flex;flex-direction:column;gap:12px;padding:16px 18px}.emby-dialog__subhead[data-v-75cb767b]{margin-top:2px;color:rgb(var(--v-theme-primary));font-size:13px;font-weight:600}.emby-pwd-box[data-v-75cb767b],.emby-subcard[data-v-75cb767b]{padding:10px 12px;border:1px solid rgba(var(--v-theme-on-surface),.08)!important;border-radius:8px;background:rgba(var(--v-theme-on-surface),.025)}.emby-dialog__footer[data-v-75cb767b]{padding:10px 18px 12px;background:rgb(var(--v-theme-surface));border-top:1px solid rgba(var(--v-theme-on-surface),.08)}@media(max-width:720px){.emby-approval-card[data-v-75cb767b]{flex-wrap:wrap}.emby-approval-card__actions[data-v-75cb767b]{width:100%;justify-content:flex-start;padding-top:4px}}@media(max-width:600px){.emby-page[data-v-75cb767b]{padding:4px 4px 14px}.emby-toolbar__right[data-v-75cb767b]{width:100%}.emby-search[data-v-75cb767b]{width:100%;flex:1 1 100%}}:root[data-theme=glass] .emby-page :is(.emby-card,.emby-approval-card){background:var(--app-surface-inset, transparent);border-color:var(--app-border-subtle, rgb(255 255 255 / .14));color:var(--app-text, inherit);transition:border-color .16s,background-color .16s}:root[data-theme=glass] .emby-page :is(.emby-card,.emby-approval-card):is(:hover,:focus-within){background:var(--app-surface-hover, rgb(255 255 255 / .055));border-color:var(--app-border, rgb(255 255 255 / .24))}:root[data-theme=glass] .emby-page .emby-approval-card.is-pending{border-color:var(--app-info-border, rgb(60 137 255 / .48))}:root[data-theme=glass] .emby-page .emby-card__stats{background:var(--app-icon-surface, rgb(255 255 255 / .05))}\n";
    if (!style.isConnected) document.head.appendChild(style);
  }
  const toast = Object.fromEntries(["success", "error", "warning", "info"].map((tone) => [
    tone,
    (title) => sdk.ui.notify({ title, tone })
  ]));
  const endpoint = (path) => "/plugins/" + pluginId + "/api/" + path.replace(/^plugin\/[^/]+\//, "").replace(/[/-]/g, "_");
  const api = {
    async saveOptions(config) {
      await sdk.request("/plugins/" + pluginId, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config })
      });
      setWidgetEnabled(config.dashboard_widget);
    },
    get(path, { params } = {}) {
      return sdk.request(endpoint(path) + (params ? "?" + new URLSearchParams(params) : ""), { method: "GET" });
    },
    post(path, data) {
      return sdk.request(endpoint(path), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
    }
  };
  const component = defineComponent2({
    name: "EmbyUsersPage",
    props: { navKey: String },
    inheritAttrs: false,
    setup(props) {
      provide("cc:toast", toast);
      const defaults = {
        VSwitch: { inset: false },
        VTextField: { class: "" },
        VSelect: { class: "" },
        VTextarea: { class: "" }
      };
      const provider = resolveComponent2("VDefaultsProvider");
      return () => h(provider, { defaults }, { default: () => h(AppPage, { api, pluginId, navKey: props.navKey }) });
    }
  });
  sdk.registerContribution({
    pluginId,
    slot: "plugin.statistics",
    key: "embyusermanager-overview",
    presentation: "dialog",
    component
  });
  const setWidgetEnabled = installDashboard(sdk, pluginId, api, component);
  sdk.registerEditor({
    domain: "plugin",
    key: pluginId,
    component: defineComponent2({
      name: "EmbyConfigEditor",
      inheritAttrs: false,
      setup(_, { attrs }) {
        provide("cc:toast", toast);
        return () => h(Config, { ...attrs, api });
      }
    })
  });
}
export {
  install
};
