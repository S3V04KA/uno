using UnoGame.Backend.Models;
using System.Text.Json;
using StackExchange.Redis;

namespace UnoGame.Backend.Services;

public class GameService
{
    private readonly Dictionary<string, GameRoom> _rooms = new();
    private int _nextCardId = 0;
    private readonly IDatabase _database;
    private const string GameKeyPrefix = "game:";

    public GameService(IConnectionMultiplexer redis)
    {
        _database = redis.GetDatabase();
        LoadSavedGames();
    }

    public Player JoinRoom(string roomName, string playerName, string connectionId)
    {
        if (!_rooms.ContainsKey(roomName))
        {
            _rooms[roomName] = new GameRoom { RoomName = roomName };
        }

        var room = _rooms[roomName];
        var player = room.Players.FirstOrDefault(p => p.Name == playerName);

        // Generate a simple room code based on room name hash
        var roomCode = roomName.GetHashCode() % 10000;

        if (player == null)
        {
            player = new Player { Name = playerName, ConnectionId = connectionId, Code = roomCode };
            room.Players.Add(player);
        }
        else
        {
            // Reconnecting player
            player.ConnectionId = connectionId;
            player.Code = roomCode;
            player.Disconnected = false;
            player.LastActivity = DateTime.UtcNow;
        }

        // Save state if game is in progress
        if (room.Ready)
        {
            SaveGameState(roomName);
        }

        return player;
    }

    public void StartGame(string roomName)
    {
        if (_rooms.TryGetValue(roomName, out var room))
        {
            room.Ready = true;
            DistributeCards(room);
            SaveGameState(roomName);
        }
    }

    public void InitializeDeck(string roomName)
    {
        if (_rooms.TryGetValue(roomName, out var room))
        {
            InitializeDeck(room);
        }
    }

    private void InitializeDeck(GameRoom room)
    {
        if (room.Cards.Count > 0) return; // Prevent reinitializing if deck already exists
        room.Cards.Clear();
        var colors = new[] { "r", "y", "g", "b" };
        var specialCards = new[] { "s", "rv", "d2" };

        // Add colored cards
        foreach (var color in colors)
        {
            // One zero
            room.Cards.Add(CreateCard($"{color}0"));

            // Two of each 1-9
            for (int num = 1; num <= 9; num++)
            {
                room.Cards.Add(CreateCard($"{color}{num}"));
                room.Cards.Add(CreateCard($"{color}{num}"));
            }

            // Two of each special card
            foreach (var special in specialCards)
            {
                room.Cards.Add(CreateCard($"{color}{special}"));
                room.Cards.Add(CreateCard($"{color}{special}"));
            }
        }

        // Add wild cards (4 each)
        for (int i = 0; i < 4; i++)
        {
            room.Cards.Add(CreateCard("kc")); // wild
            room.Cards.Add(CreateCard("kg")); // wild draw 4
        }

        // Shuffle the deck
        ShuffleDeck(room.Cards);
    }

    private Card CreateCard(string type)
    {
        return new Card
        {
            Id = _nextCardId++,
            Type = type,
            Owner = "draw",
            Transform = new Transform { X = 0, Y = 0, Z = 0, Angle = 0, Scale = 1 },
            PlayedAt = DateTime.UtcNow
        };
    }

    private void ShuffleDeck(List<Card> cards)
    {
        var random = new Random();
        for (int i = cards.Count - 1; i > 0; i--)
        {
            int j = random.Next(i + 1);
            (cards[i], cards[j]) = (cards[j], cards[i]);
        }
    }

    private void DistributeCards(GameRoom room)
    {
        // Deal 7 cards to each player
        for (int i = 0; i < 7; i++)
        {
            foreach (var player in room.Players)
            {
                var card = room.Cards.First(c => c.Owner == "draw");
                card.Owner = player.Name;
                player.Hand.Add(card);
            }
        }

        // Set first card to discard pile
        var firstCard = room.Cards.First(c => c.Owner == "draw");
        firstCard.Owner = "dsc";
        firstCard.PlayedAt = DateTime.UtcNow;
        room.CurrentColor = GetCardColor(firstCard, room);

        // Set initial turn
        room.CurrentTurnIndex = 0;
        for (int i = 0; i < room.Players.Count; i++)
        {
            room.Players[i].Turn = (i == 0);
        }
    }

    private string? GetCardColor(Card card, GameRoom room)
    {
        if (string.IsNullOrEmpty(card.Type)) return null;
        if (card.Type.StartsWith("r")) return "r";
        if (card.Type.StartsWith("y")) return "y";
        if (card.Type.StartsWith("g")) return "g";
        if (card.Type.StartsWith("b")) return "b";
        return room.CurrentColor; // For wild cards, keep current color
    }

    public GameState GetGameState(string roomName, Player? specificPlayer = null)
    {
        if (!_rooms.TryGetValue(roomName, out var room))
        {
            return new GameState();
        }

        // Build allCards list for frontend
        var allCards = new List<Card>();
        
        // Add all draw pile cards
        allCards.AddRange(room.Cards.Where(c => c.Owner == "draw"));
        
        // Add discard pile (sorted by PlayedAt descending so last played is first)
        allCards.AddRange(room.Cards.Where(c => c.Owner == "dsc").OrderByDescending(c => c.PlayedAt));
        
        // Add each player's hand
        foreach (var player in room.Players)
        {
            if (player.Hand != null)
            {
                allCards.AddRange(player.Hand);
            }
        }

        var state = new GameState
        {
            Game = new GameRoom
            {
                RoomName = room.RoomName,
                Players = room.Players,
                Cards = allCards,
                Events = room.Events,
                Ready = room.Ready,
                Winner = room.Winner,
                CurrentTurnIndex = room.CurrentTurnIndex,
                ReverseDirection = room.ReverseDirection,
                CurrentColor = room.CurrentColor,
                DrawPenalty = room.DrawPenalty
            },
            Clients = room.Players.Select(p => new Player {
                Name = p.Name,
                Ready = p.Ready,
                Turn = p.Turn,
                HandCount = p.Hand.Count,
                Disconnected = p.Disconnected
            }).ToList()
        };

        if (specificPlayer != null)
        {
            state.Client = new Player
            {
                Name = specificPlayer.Name,
                Code = specificPlayer.Code,
                Ready = specificPlayer.Ready,
                Turn = specificPlayer.Turn,
                TakeOrLeave = specificPlayer.TakeOrLeave,
                Hand = specificPlayer.Hand
            };
        }

        return state;
    }

    public GameState GetGameState(string roomName)
    {
        return GetGameState(roomName, null);
    }

    public string? GetRoomByConnectionId(string connectionId)
    {
        foreach (var room in _rooms.Values)
        {
            if (room.Players.Any(p => p.ConnectionId == connectionId))
            {
                return room.RoomName;
            }
        }
        return null;
    }

    public Player? GetPlayerByConnectionId(string roomName, string connectionId)
    {
        if (_rooms.TryGetValue(roomName, out var room))
        {
            return room.Players.FirstOrDefault(p => p.ConnectionId == connectionId);
        }
        return null;
    }

    public IEnumerable<Player> GetRoomPlayers(string roomName)
    {
        if (_rooms.TryGetValue(roomName, out var room))
        {
            return room.Players;
        }
        return Enumerable.Empty<Player>();
    }

    public IEnumerable<string> GetAvailableRooms()
    {
        return _rooms.Where(r => !r.Value.Ready).Select(r => r.Key);
    }

    public bool PlayCard(string roomName, string playerName, int cardId, string? chosenColor = null)
    {
        if (!_rooms.TryGetValue(roomName, out var room))
            return false;

        var player = room.Players.FirstOrDefault(p => p.Name == playerName);
        if (player == null || !player.Turn)
            return false;

        var card = player.Hand.FirstOrDefault(c => c.Id == cardId) ?? player.TakeOrLeave;
        if (card == null || card.Id != cardId)
            return false;

        // For wild cards, chosenColor is required
        if ((card.Type == "kc" || card.Type == "kg") && string.IsNullOrEmpty(chosenColor))
            return false;

        // Special check for Wild Draw 4: can't play if player has other playable cards
        if (card.Type == "kg" && player.Hand.Any(c => c != card && IsValidMove(c, room)))
            return false;

        if (!IsValidMove(card, room))
            return false;

        // Move card to discard
        card.Owner = "dsc";
        card.PlayedAt = DateTime.UtcNow;
        player.Hand.Remove(card);
        if (card == player.TakeOrLeave)
        {
            player.TakeOrLeave = null;
        }

        // Keep only last 5 cards in discard pile
        var discardPile = room.Cards.Where(c => c.Owner == "dsc").OrderBy(c => c.PlayedAt).ToList();
        if (discardPile.Count > 5)
        {
            var cardsToRemove = discardPile.Take(discardPile.Count - 5);
            room.Cards.RemoveAll(c => cardsToRemove.Contains(c));
        }

        // Calculate next player
        int direction = room.ReverseDirection ? -1 : 1;
        int nextPlayerIndex = (room.CurrentTurnIndex + direction + room.Players.Count) % room.Players.Count;

        // Handle special cards
        nextPlayerIndex = HandleSpecialCard(card, room, chosenColor, nextPlayerIndex, direction);

        // Check for win
        if (player.Hand.Count == 0)
        {
            room.Winner = player.Name;
        }

        // Move to next turn
        room.CurrentTurnIndex = nextPlayerIndex;
        for (int i = 0; i < room.Players.Count; i++)
        {
            room.Players[i].Turn = (i == nextPlayerIndex);
        }

        SaveGameState(roomName);

        return true;
    }

    public bool DrawCard(string roomName, string playerName)
    {
        if (!_rooms.TryGetValue(roomName, out var room))
            return false;

        var player = room.Players.FirstOrDefault(p => p.Name == playerName);
        if (player == null || !player.Turn)
            return false;

        // Prevent drawing if player has playable cards
        if (player.Hand.Any(c => IsValidMove(c, room)))
            return false;

        // Prevent drawing if already have a drawn card waiting
        if (player.TakeOrLeave != null)
            return false;

        if (!room.Cards.Any(c => c.Owner == "draw"))
        {
            ReshuffleDeck(room);
        }
        var drawCard = room.Cards.FirstOrDefault(c => c.Owner == "draw");
        if (drawCard == null)
            return false;

        drawCard.Owner = player.Name;
        player.Hand.Add(drawCard);

        // If drawn card is playable, set TakeOrLeave; otherwise, next turn
        if (IsValidMove(drawCard, room))
        {
            player.TakeOrLeave = drawCard;
        }
        else
        {
            int direction = room.ReverseDirection ? -1 : 1;
            room.CurrentTurnIndex = (room.CurrentTurnIndex + direction + room.Players.Count) % room.Players.Count;
            for (int i = 0; i < room.Players.Count; i++)
            {
                room.Players[i].Turn = (i == room.CurrentTurnIndex);
            }
        }

        SaveGameState(roomName);

        return true;
    }

    public bool PassTurn(string roomName, string playerName)
    {
        if (!_rooms.TryGetValue(roomName, out var room))
            return false;

        var player = room.Players.FirstOrDefault(p => p.Name == playerName);
        if (player == null || !player.Turn)
            return false;

        // Can only pass if there's a TakeOrLeave card waiting
        if (player.TakeOrLeave == null)
            return false;

        player.TakeOrLeave = null;
        int direction = room.ReverseDirection ? -1 : 1;
        room.CurrentTurnIndex = (room.CurrentTurnIndex + direction + room.Players.Count) % room.Players.Count;
        for (int i = 0; i < room.Players.Count; i++)
        {
            room.Players[i].Turn = (i == room.CurrentTurnIndex);
        }

        SaveGameState(roomName);

        return true;
    }

    private bool IsValidMove(Card card, GameRoom room)
    {
        if (string.IsNullOrEmpty(card.Type))
            return false;

        // Wild cards are always playable
        if (card.Type == "kc" || card.Type == "kg")
            return true;

        var topCard = room.Cards.Where(c => c.Owner == "dsc").OrderByDescending(c => c.PlayedAt).FirstOrDefault();
        if (topCard == null)
            return true;

        // Match color or number
        var cardColor = GetCardColor(card, room);
        var topColor = GetCardColor(topCard, room);

        if (topCard.Type?.StartsWith("k") == true)
        {
            // For wild top card, only match color
            return cardColor == topColor;
        }
        else
        {
            if (cardColor == topColor)
                return true;

            // Match number/symbol
            var cardValue = card.Type.Substring(1);
            var topValue = topCard.Type?.Substring(1);

            return cardValue == topValue;
        }
    }

    private int HandleSpecialCard(Card card, GameRoom room, string? chosenColor, int nextPlayerIndex, int direction)
    {
        if (string.IsNullOrEmpty(card.Type))
            return nextPlayerIndex;

        switch (card.Type)
        {
            case "rs": case "ys": case "gs": case "bs": // Skip
                nextPlayerIndex = (nextPlayerIndex + direction + room.Players.Count) % room.Players.Count;
                break;
            case "rrv": case "yrv": case "grv": case "brv": // Reverse
                room.ReverseDirection = !room.ReverseDirection;
                direction = room.ReverseDirection ? -1 : 1;
                break;
            case "rd2": case "yd2": case "gd2": case "bd2": // Draw 2
                DrawCardsForPlayer(room, nextPlayerIndex, 2);
                nextPlayerIndex = (nextPlayerIndex + direction + room.Players.Count) % room.Players.Count;
                break;
            case "kc": // Wild
                room.CurrentColor = chosenColor;
                break;
            case "kg": // Wild Draw 4
                room.CurrentColor = chosenColor;
                DrawCardsForPlayer(room, nextPlayerIndex, 4);
                nextPlayerIndex = (nextPlayerIndex + direction + room.Players.Count) % room.Players.Count;
                break;
        }

        return nextPlayerIndex;
    }



    private void DrawCardsForPlayer(GameRoom room, int playerIndex, int count)
    {
        for (int i = 0; i < count; i++)
        {
            if (!room.Cards.Any(c => c.Owner == "draw"))
            {
                ReshuffleDeck(room);
            }
            var drawCard = room.Cards.FirstOrDefault(c => c.Owner == "draw");
            if (drawCard != null)
            {
                drawCard.Owner = room.Players[playerIndex].Name;
                room.Players[playerIndex].Hand.Add(drawCard);
            }
        }
    }

    private void ReshuffleDeck(GameRoom room)
    {
        var discardPile = room.Cards.Where(c => c.Owner == "dsc").ToList();
        if (discardPile.Count <= 1) return;

        var topCard = discardPile.OrderByDescending(c => c.PlayedAt).First();
        var cardsToShuffle = discardPile.Where(c => c != topCard).ToList();

        foreach (var card in cardsToShuffle)
        {
            card.Owner = "draw";
            card.Transform = new Transform { X = 0, Y = 0, Z = 0, Angle = 0, Scale = 1 };
        }

        ShuffleDeck(cardsToShuffle);
    }

    public void RemovePlayer(string roomName, string connectionId)
    {
        if (_rooms.TryGetValue(roomName, out var room))
        {
            room.Players.RemoveAll(p => p.ConnectionId == connectionId);
            if (room.Players.Count == 0)
            {
                _rooms.Remove(roomName);
            }
        }
    }

    private void SaveGameState(string roomName)
    {
        if (!_rooms.TryGetValue(roomName, out var room) || !room.Ready)
            return;

        if (room.Winner != null)
        {
            // Game finished, remove save
            _database.KeyDelete($"{GameKeyPrefix}{roomName}");
        }
        else
        {
            var json = JsonSerializer.Serialize(room, new JsonSerializerOptions { WriteIndented = true });
            _database.StringSet($"{GameKeyPrefix}{roomName}", json);
        }
    }

    private void LoadSavedGames()
    {
        var server = _database.Multiplexer.GetServer(_database.Multiplexer.GetEndPoints()[0]);
        var keys = server.Keys(pattern: $"{GameKeyPrefix}*");
        foreach (var key in keys)
        {
            try
            {
                var json = _database.StringGet(key);
                if (json.HasValue)
                {
                    var room = JsonSerializer.Deserialize<GameRoom>(json.ToString());
                    if (room != null)
                    {
                        _rooms[room.RoomName] = room;
                        // Update next card ID to avoid conflicts
                        foreach (var card in room.Cards)
                        {
                            if (card.Id >= _nextCardId)
                                _nextCardId = card.Id + 1;
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                // Log error but continue
                Console.WriteLine($"Error loading saved game {key}: {ex.Message}");
            }
        }
    }

    public void MarkPlayerDisconnected(string roomName, string connectionId)
    {
        if (_rooms.TryGetValue(roomName, out var room))
        {
            var player = room.Players.FirstOrDefault(p => p.ConnectionId == connectionId);
            if (player != null)
            {
                player.Disconnected = true;
                player.LastActivity = DateTime.UtcNow;
                SaveGameState(roomName);

                // If all players are disconnected, remove the room
                if (room.Players.All(p => p.Disconnected))
                {
                    _rooms.Remove(roomName);
                    // Remove from Redis if saved
                    _database.KeyDelete($"{GameKeyPrefix}{roomName}");
                }
            }
        }
    }
}