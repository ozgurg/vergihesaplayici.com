import type { Font, SatoriOptions } from "satori";
import satori from "satori";
import sharp from "sharp";
import { html } from "satori-html";

const FONT_VERSION = "6.0.2";
const OG_IMAGE_QUALITY = 75;
const OG_IMAGE_WIDTH_IN_PIXELS = 1_200;
const OG_IMAGE_HEIGHT_IN_PIXELS = 627;
const DEBUG = import.meta.env.DEV;

const fontCache = new Map<string, Font>();
const loadFont = async (url: `https://${string}.ttf`, name: Font["name"]): Promise<Font> => {
    const cacheKey = `${name}-${url}`;
    const cachedFont = fontCache.get(cacheKey);
    if (cachedFont) {
        return cachedFont;
    }
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Failed to load font "${name}" from ${url}: ${response.status} ${response.statusText}`);
    }
    const font: Font = {
        data: await response.arrayBuffer(),
        name
    };
    fontCache.set(cacheKey, font);
    return font;
};

const svgToJpgBuffer = (svgString: string, width: number, height: number): Promise<Buffer> => {
    return sharp(Buffer.from(svgString), { limitInputPixels: false })
        .resize(width, height)
        .jpeg({ mozjpeg: true, quality: OG_IMAGE_QUALITY })
        .toBuffer();
};

const toSatori = (template: string, options: SatoriOptions): Promise<string> => {
    return satori(html(template), options);
};

const toResponse = async (svgString: string, width: number, height: number): Promise<Response> => {
    const jpgBuffer = await svgToJpgBuffer(svgString, width, height);
    return new Response(new Uint8Array(jpgBuffer), {
        headers: {
            "Content-Type": "image/jpeg"
        }
    });
};


type OgImageResult = {
    debug: boolean;
    size: {
        width: number;
        height: number;
    };
    fonts: {
        normal: Font;
        bold: Font;
    },
    build: (template: string) => Promise<Response>;
};

export const ogImage = async (): Promise<OgImageResult> => {
    const fonts = {
        normal: await loadFont(`https://cdn.jsdelivr.net/fontsource/fonts/google-sans@${FONT_VERSION}/latin-500-normal.ttf`, "Normal"),
        bold: await loadFont(`https://cdn.jsdelivr.net/fontsource/fonts/google-sans@${FONT_VERSION}/latin-700-normal.ttf`, "Bold")
    };

    const satoriOptions = {
        width: OG_IMAGE_WIDTH_IN_PIXELS,
        height: OG_IMAGE_HEIGHT_IN_PIXELS,
        debug: DEBUG,
        fonts: Object.values(fonts)
    };

    const size = {
        width: OG_IMAGE_WIDTH_IN_PIXELS,
        height: OG_IMAGE_HEIGHT_IN_PIXELS
    };

    return {
        debug: DEBUG,
        size,
        fonts,
        async build(template: string): Promise<Response> {
            const svgString = await toSatori(template, satoriOptions);
            return toResponse(svgString, size.width, size.height);
        }
    };
};
