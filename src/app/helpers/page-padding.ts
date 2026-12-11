export const getPagePaddingKeys = (pageIndex: number) => {
    const isEvenPage = (pageIndex + 1) % 2 === 0;

    return {
        left: isEvenPage ? 'paddingIn' : 'paddingOut',
        right: isEvenPage ? 'paddingOut' : 'paddingIn',
    } as const;
};
