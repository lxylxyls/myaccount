/**
 * 应用入口（建议保持足够“薄”）
 * - 负责组装：导航、全局 Provider、全局样式等
 * - 具体页面放到 src/screens 下
 */

import React, { useEffect } from 'react';
import { Alert, Clipboard } from 'react-native';
import installations from '@react-native-firebase/installations';
import HomeScreen from './screens/HomeScreen';

export default function App() {
  useEffect(() => {
    // 启动时获取并打印 Installation ID
    getFirebaseInfo();
  }, []);

  const getFirebaseInfo = async () => {
    try {
      const id = await installations().getId();
      const token = await installations().getToken();
      console.log('🔥 Firebase Installation ID:', id);
      console.log('🔥 Firebase Auth Token:', token);
      
      // 方便在开发包中查看
      Alert.alert(
        'Firebase Info',
        `ID: ${id}\n\nToken: ${token.substring(0, 15)}...`,
        [
          { text: 'Copy Token', onPress: () => Clipboard.setString(token) },
          { text: 'OK' }
        ]
      );
    } catch (error) {
      console.error('Failed to get Firebase info:', error);
    }
  };

  return <HomeScreen />;
}
