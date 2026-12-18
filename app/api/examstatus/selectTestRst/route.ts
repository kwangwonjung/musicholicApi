import { NextRequest, NextResponse } from 'next/server';
import { corsHeaders, handleOptions, fetchSupabaseApi } from '@/lib/supabase-helper';

const DEFAULT_ORDER = 'TEST_DATE.desc,TEST_SCORE.asc';

// 허용된 정렬 기준 화이트리스트 (PostgREST 형식)
const ALLOWED_ORDERS: Record<string, string> = {
  [DEFAULT_ORDER]: DEFAULT_ORDER,
  'DIS_TEST_DATE desc, TEST_GRP_NM asc, TEST_DATE.desc,TEST_SCORE.asc':
    'DIS_TEST_DATE.desc,TEST_GRP_NM.asc,TEST_DATE.desc,TEST_SCORE.asc',
  'DIS_TEST_DATE.desc,TEST_GRP_NM.asc,TEST_DATE.desc,TEST_SCORE.asc':
    'DIS_TEST_DATE.desc,TEST_GRP_NM.asc,TEST_DATE.desc,TEST_SCORE.asc',
};

export async function OPTIONS() {
  return handleOptions();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { startDate, endDate, useYn, tester, order } = body;

    // 필수 값 검증
    if (!startDate || !endDate) {
      return NextResponse.json(
        { success: false, message: '필수 파라미터 누락: startDate와 endDate는 필수 입력값입니다.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const resolvedOrder =
      typeof order === 'string' && ALLOWED_ORDERS[order]
        ? ALLOWED_ORDERS[order]
        : DEFAULT_ORDER;

    // 쿼리스트링 조합
    const queryParams = new URLSearchParams();
    queryParams.append('select', '*');
    queryParams.append('TEST_DATE', `gte.${startDate}`);
    queryParams.append('TEST_DATE', `lt.${endDate}`);
    queryParams.append('order', resolvedOrder);

    if (useYn) queryParams.append('USE_YN', `eq.${useYn}`);
    if (tester) queryParams.append('TESTER', `eq.${tester}`);

    // 공통 함수 호출
    const data = await fetchSupabaseApi(`/rest/v1/V_TEST_RST?${queryParams.toString()}`, 'GET');

    return NextResponse.json({ success: true, data }, { status: 200, headers: corsHeaders });
  } catch (error: any) {
    console.error('Server Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: '서버 내부 오류가 발생했습니다.',
        error: error.error || error.message,
      },
      { status: error.status || 500, headers: corsHeaders }
    );
  }
}