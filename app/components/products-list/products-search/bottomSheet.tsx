import { FlatList, StyleSheet, Text, View } from "react-native"
import { RefObject } from "react"
import ExpoBottomSheet from "@expo/ui/community/bottom-sheet"
import Product from "@/components/products-search/product"
import { useProductsSearchList } from "@/hooks/products-search/useProductsSearchList"
import useThemes from "@/hooks/themes/useThemes"
import AppBottomSheet from "@/components/native/bottom-sheet/appBottomSheet"
import { BlurView } from "expo-blur"

type Props = {
    sheetRef: RefObject<ExpoBottomSheet | null>
    onClose: () => void
}

export default function BottomSheet({ sheetRef, onClose }: Props) {
    const { vars, appearance } = useThemes()
    const { states, refs, actions } = useProductsSearchList()

    return (
        <AppBottomSheet
            ref={sheetRef}
            index={-1}
            snapPoints={["50%", "75%", "100%"]}
            enablePanDownToClose
            onClose={onClose}
            backgroundMode="adaptive"
        >
            <View style={styles.container}>
                <View style={styles.headerWrapper}>
                    <BlurView intensity={10} tint={appearance} style={styles.blurContent}>
                        <Text style={[styles.headerText, { color: vars.tertiaryTextColor }]}>
                            Found results: {states.total}
                        </Text>

                        <Text style={[styles.headerText, { color: vars.tertiaryTextColor }]}>
                            Last updated: {states.dateUpdated}
                        </Text>
                    </BlurView>
                </View>

                <FlatList
                    ref={refs.flatListRef}
                    data={states.products}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContent}
                    keyExtractor={(item, index) => item.pid + index}
                    renderItem={({ item }) => <Product product={item} />}
                    ListEmptyComponent={
                        states.products.length === 0 ? (
                            <Text style={[styles.emptyText, { color: vars.textColor }]}>No results found</Text>
                        ) : undefined
                    }
                    onEndReached={actions.getNextPage}
                    onEndReachedThreshold={0.5}
                />
            </View>
        </AppBottomSheet>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 12,
    },
    headerWrapper: {
        position: "absolute",
        top: -40,
        left: 0,
        right: 0,
        height: 88,
        zIndex: 10,
        overflow: "hidden",
    },
    blurContent: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 48,
        paddingBottom: 5,
        flexDirection: "row",
        justifyContent: "space-between",
    },
    headerText: {
        marginBottom: 10,
    },
    listContent: {
        paddingTop: 64,
    },
    emptyText: {
        paddingLeft: 10,
        marginTop: 10,
    },
})
