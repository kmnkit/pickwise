import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

function getAI() {
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
}

export async function POST(request: NextRequest) {
  try {
    const { imageUrl, productName } = await request.json();

    if (!imageUrl || !productName) {
      return NextResponse.json(
        { error: "imageUrl and productName are required" },
        { status: 400 }
      );
    }

    // Fetch the image and convert to base64
    const imageResponse = await fetch(imageUrl);
    const imageBuffer = await imageResponse.arrayBuffer();
    const base64Image = Buffer.from(imageBuffer).toString("base64");
    const mimeType = imageResponse.headers.get("content-type") || "image/jpeg";

    const response = await getAI().models.generateContent({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Image,
              },
            },
            {
              text: `이 영수증 또는 결제 내역 이미지를 분석해주세요.

다음 정보를 JSON 형식으로 추출해주세요:
1. productName: 구매한 제품명 (없으면 null)
2. date: 구매 날짜 (YYYY-MM-DD 형식, 없으면 null)
3. store: 구매처 이름 (없으면 null)
4. verified: "${productName}"과 영수증의 제품이 동일하거나 매우 유사한 제품인지 (true/false)

JSON만 반환해주세요. 마크다운 코드블록 없이 순수 JSON만 응답해주세요.`,
            },
          ],
        },
      ],
    });

    const text = response.text || "";

    // Parse JSON from response
    let receiptData;
    let verified = false;

    try {
      const cleaned = text.replace(/```json\n?|\n?```/g, "").trim();
      receiptData = JSON.parse(cleaned);
      verified = receiptData.verified === true;
    } catch {
      return NextResponse.json({
        verified: false,
        receiptData: null,
        error: "OCR parsing failed",
      });
    }

    return NextResponse.json({
      verified,
      receiptData: {
        productName: receiptData.productName || null,
        date: receiptData.date || null,
        store: receiptData.store || null,
      },
    });
  } catch (error) {
    console.error("Receipt verification error:", error);
    return NextResponse.json(
      { verified: false, receiptData: null, error: "Verification failed" },
      { status: 500 }
    );
  }
}
