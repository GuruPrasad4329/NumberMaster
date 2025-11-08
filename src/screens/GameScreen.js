import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  FlatList,
  Animated,
} from 'react-native';
import { Audio } from 'expo-av';

const COLS = 4;
const CELL_SIZE = 64;
const CELL_MARGIN = 6;
const TOTAL_ROWS = 6; // maximum rows available
const START_ROWS = 3; // start with 3 rows visible

export default function GameScreen() {
  const [grid, setGrid] = useState([]);
  const [selected, setSelected] = useState([]);
  const [matched, setMatched] = useState([]);
  const [timeLeft, setTimeLeft] = useState(120);
  const [level, setLevel] = useState(1);
  const [showLevelComplete, setShowLevelComplete] = useState(false);
  const [rowsVisible, setRowsVisible] = useState(START_ROWS);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const fadeOverlay = useRef(new Animated.Value(0)).current;

  // 🎵 Sound refs
  const matchSound = useRef(null);
  const wrongSound = useRef(null);
  const levelSound = useRef(null);

  // 🔓 Unlock audio context
  useEffect(() => {
    const unlockAudio = async () => {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          playThroughEarpieceAndroid: false,
        });
      } catch (e) {
        console.log('Audio unlock failed:', e);
      }
    };
    unlockAudio();
  }, []);

  // 🎵 Load sounds
  useEffect(() => {
    const loadSounds = async () => {
      try {
        matchSound.current = new Audio.Sound();
        wrongSound.current = new Audio.Sound();
        levelSound.current = new Audio.Sound();

        await matchSound.current.loadAsync(require('../../assets/match.mp3'));
        await wrongSound.current.loadAsync(require('../../assets/wrong.mp3'));
        await levelSound.current.loadAsync(require('../../assets/level.mp3'));
        console.log('✅ Sounds loaded');
      } catch (error) {
        console.warn('⚠️ Sound load error:', error);
      }
    };
    loadSounds();

    return () => {
      matchSound.current?.unloadAsync();
      wrongSound.current?.unloadAsync();
      levelSound.current?.unloadAsync();
    };
  }, []);

  // 🔁 Generate grid when level changes
  useEffect(() => {
    generateSolvableGrid(level);
  }, [level]);

  // ⏱ Timer
  useEffect(() => {
    if (timeLeft > 0 && matched.length < rowsVisible * COLS) {
      const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && matched.length < rowsVisible * COLS) {
      Alert.alert('⏰ Time Up!', 'Try again!', [
        { text: 'Restart Level', onPress: () => restartLevel() },
      ]);
    }
  }, [timeLeft, matched, grid, rowsVisible]);

  // ⏳ Level time — all 2 minutes
  const getLevelTime = () => 120;

  // 🧩 Generate solvable grid
  const generateSolvableGrid = useCallback((currentLevel = 1) => {
    const totalCells = TOTAL_ROWS * COLS;
    const pairs = [];
    let possiblePairs;

    if (currentLevel === 1) {
      possiblePairs = [
        [1, 9],
        [2, 8],
        [3, 7],
        [4, 6],
        [5, 5],
      ];
    } else if (currentLevel === 2) {
      possiblePairs = [
        [1, 9],
        [2, 8],
        [3, 7],
        [4, 6],
        [5, 5],
        [6, 4],
        [7, 3],
      ];
    } else {
      possiblePairs = [
        [1, 9],
        [2, 8],
        [3, 7],
        [4, 6],
        [5, 5],
        [9, 1],
        [8, 2],
        [6, 4],
        [7, 3],
      ];
    }

    while (pairs.length * 2 < totalCells) {
      const randomPair =
        possiblePairs[Math.floor(Math.random() * possiblePairs.length)];
      pairs.push([...randomPair]);
    }

    const flat = pairs.flat();
    for (let i = flat.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [flat[i], flat[j]] = [flat[j], flat[i]];
    }

    setGrid(flat);
    setMatched([]);
    setSelected([]);
    setRowsVisible(START_ROWS);
    setTimeLeft(getLevelTime());
  }, []);

  // 🕹️ Handle cell press
  const handlePress = async (index) => {
    if (matched.includes(index) || selected.includes(index)) return;
    if (index >= rowsVisible * COLS) return; // only active rows clickable

    const newSelected = [...selected, index];
    setSelected(newSelected);

    if (newSelected.length === 2) {
      const first = grid[newSelected[0]];
      const second = grid[newSelected[1]];

      const isMatch = first === second || first + second === 10;

      if (isMatch) {
        try {
          await matchSound.current?.playFromPositionAsync(0);
        } catch (e) {
          console.log('Sound replay error:', e);
        }
        setMatched((m) => [...m, ...newSelected]);
        setSelected([]);

        setTimeout(() => {
          if (matched.length + 2 === rowsVisible * COLS) {
            handleLevelComplete();
          }
        }, 300);
      } else {
        try {
          await wrongSound.current?.playFromPositionAsync(0);
        } catch (e) {
          console.log('Sound replay error:', e);
        }
        triggerShake();
        setTimeout(() => setSelected([]), 500);
      }
    }
  };

  const triggerShake = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleLevelComplete = async () => {
    try {
      await levelSound.current?.playFromPositionAsync(0);
    } catch (e) {
      console.log('Level sound error:', e);
    }
    setShowLevelComplete(true);
    Animated.sequence([
      Animated.timing(fadeOverlay, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.delay(800),
      Animated.timing(fadeOverlay, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => {
      setShowLevelComplete(false);
      if (level < 3) {
        setLevel((l) => l + 1);
      } else {
        Alert.alert('🏆 Game Complete!', 'You finished all levels!', [
          { text: 'Restart', onPress: () => restartLevel(1) },
        ]);
      }
    });
  };

  const restartLevel = (keepLevel = level) => {
    generateSolvableGrid(keepLevel);
  };

  const addRow = () => {
    if (rowsVisible < TOTAL_ROWS) {
      setRowsVisible((r) => r + 1);
    }
  };

  const renderItem = ({ item, index }) => {
    const active = index < rowsVisible * COLS;
    return (
      <AnimatedCell
        number={active ? item : ''}
        index={index}
        isSelected={selected.includes(index)}
        isMatched={matched.includes(index)}
        onPress={handlePress}
        shakeAnim={shakeAnim}
        active={active}
      />
    );
  };

  const gridWidth = COLS * (CELL_SIZE + CELL_MARGIN * 2);
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Level {level}</Text>
      <Text style={styles.timer}>⏱ {formatTime(timeLeft)}</Text>

      <View style={[styles.gridContainer, { width: gridWidth }]}>
        <FlatList
          data={grid}
          renderItem={renderItem}
          keyExtractor={(_, idx) => idx.toString()}
          numColumns={COLS}
          scrollEnabled={false}
          columnWrapperStyle={{ justifyContent: 'space-between' }}
        />
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.button} onPress={addRow}>
          <Text style={styles.buttonText}>➕ Add Row</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={() => restartLevel()}>
          <Text style={styles.buttonText}>🔄 Restart</Text>
        </TouchableOpacity>
      </View>

      {showLevelComplete && (
        <Animated.View style={[styles.overlay, { opacity: fadeOverlay }]}>
          <Text style={styles.overlayText}>✨ Level Complete!</Text>
        </Animated.View>
      )}
    </View>
  );
}

// 🎨 Animated cell component
const AnimatedCell = ({ number, index, isSelected, isMatched, onPress, shakeAnim, active }) => {
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isMatched) {
      Animated.timing(fadeAnim, {
        toValue: 0.2,
        duration: 400,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [isMatched]);

  return (
    <Animated.View
      style={[
        styles.cellContainer,
        { transform: [{ translateX: shakeAnim }] },
      ]}
    >
      <Animated.View
        style={[
          styles.cell,
          isSelected && styles.selected,
          isMatched && styles.matched,
          !active && styles.inactive,
          { opacity: fadeAnim },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onPress(index)}
          disabled={isMatched || !active}
          style={styles.touchArea}
        >
          <Text style={styles.number}>{number}</Text>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#1b1b2f',
    paddingTop: 40,
  },
  header: { fontSize: 24, color: '#fff', fontWeight: 'bold', marginBottom: 8 },
  timer: { fontSize: 18, color: '#f4d160', marginBottom: 16 },
  gridContainer: { alignItems: 'center' },
  cellContainer: { margin: CELL_MARGIN },
  cell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    backgroundColor: '#0077b6',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    elevation: 4,
  },
  selected: { backgroundColor: '#00b4d8' },
  matched: { backgroundColor: '#555' },
  inactive: { backgroundColor: '#2b2b40' },
  touchArea: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  number: { fontSize: 22, color: 'white', fontWeight: 'bold' },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 24,
    gap: 12,
  },
  button: {
    padding: 12,
    backgroundColor: '#f4d160',
    borderRadius: 10,
    minWidth: 120,
    alignItems: 'center',
  },
  buttonText: { fontSize: 16, color: '#000', fontWeight: 'bold' },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayText: {
    fontSize: 32,
    color: '#fff',
    fontWeight: 'bold',
  },
});
