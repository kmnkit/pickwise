import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

function getAI() {
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
}

function getAdminDb() {
  if (getApps().length === 0) {
    initializeApp({
      credential: cert({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      }),
    });
  }
  return getFirestore();
}

export async function POST(request: NextRequest) {
  try {
    const { productId, productName, recommendations } = await request.json();

    if (!productName || !recommendations?.length) {
      return NextResponse.json(
        { error: "productName and recommendations are required" },
        { status: 400 }
      );
    }

    // Prioritize verified recommendations
    const sorted = [...recommendations].sort(
      (a: { isVerified: boolean }, b: { isVerified: boolean }) =>
        (b.isVerified ? 1 : 0) - (a.isVerified ? 1 : 0)
    );

    const reviewTexts = sorted
      .slice(0, 20)
      .map(
        (r: { isVerified: boolean; reason: string }, i: number) =>
          `${i + 1}. ${r.isVerified ? "[실구매 인증]" : ""} ${r.reason}`
      )
      .join("\n");

    const response = await getAI().models.generateContent({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `다음은 "${productName}" 제품에 대한 사용자 추천 리뷰입니다:\n\n${reviewTexts}\n\n위 리뷰들을 분석하여 200자 이내의 핵심 장단점 요약을 작성해주세요.\n- [실구매 인증] 태그가 있는 리뷰를 우선 반영\n- 자연스러운 한국어로 작성\n- 장점과 단점을 균형있게 포함\n- 요약만 반환 (추가 설명 없이)`,
            },
          ],
        },
      ],
    });

    const summary = response.text?.trim() || "";

    // Select best review: highest-liked verified recommendation
    const verifiedRecs = sorted.filter(
      (r: { isVerified: boolean }) => r.isVerified
    );
    const bestRec = verifiedRecs.sort(
      (a: { likes: number }, b: { likes: number }) => (b.likes ?? 0) - (a.likes ?? 0)
    )[0] as { reason: string; userId: string; userName?: string } | undefined;

    // Save to Firestore if productId provided
    if (productId) {
      try {
        const adminDb = getAdminDb();
        const updateData: Record<string, unknown> = {
          aiSummary: summary,
          aiSummaryUpdatedAt: new Date(),
        };
        if (bestRec) {
          updateData.bestReview = {
            text: bestRec.reason,
            userId: bestRec.userId,
            displayName: bestRec.userName || "익명 사용자",
          };
        }
        await adminDb.doc(`products/${productId}`).update(updateData);
      } catch (dbError) {
        console.error("Failed to update product with summary:", dbError);
      }
    }

    return NextResponse.json({
      summary,
      bestReview: bestRec
        ? { text: bestRec.reason, userId: bestRec.userId }
        : null,
    });
  } catch (error) {
    console.error("Summary generation error:", error);
    return NextResponse.json(
      { error: "Summary generation failed" },
      { status: 500 }
    );
  }
}
