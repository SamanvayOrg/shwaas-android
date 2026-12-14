import {StyleSheet, View} from "react-native";
import {Button, useTheme} from "react-native-paper";
import {useSafeAreaInsets} from "react-native-safe-area-context";

const styles = StyleSheet.create({
    contentStyle: {width: '100%', height: 70, flexDirection: 'row-reverse'},
    containerStyle: {width: '100%', borderRadius: 0},
    labelStyle: {fontSize: 20, lineHeight: 28}
});

export default (props) => {
    const insets = useSafeAreaInsets();
    const theme = useTheme();
    return <View style={{paddingBottom: insets.bottom, backgroundColor: theme.colors.primary}}>
        <Button
            {...props}
            style={styles.containerStyle}
            contentStyle={styles.contentStyle}
            labelStyle={styles.labelStyle}
            mode={'contained'}>
            {props.children}
        </Button>
    </View>;
};
