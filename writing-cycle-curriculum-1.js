/* Original bilingual curriculum: matched reason/example paths. */
window.CopeakWritingCycleArticles.push(...[
  {
    "id": "essay-a1-02",
    "level": "A1",
    "genre": "学校生活・学習",
    "skill": "主張・理由・具体例・まとめ",
    "pattern": "Opinion → Reason → Example → Conclusion",
    "articles": [
      {
        "title": "Reading every day",
        "ja": "毎日の読書",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Students should read books every day.",
              "ja": "生徒は毎日本を読むべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "Do you read every day?",
                  "ja": "毎日読書をしますか。",
                  "label": "Question"
                },
                {
                  "en": "Books are part of our lives.",
                  "ja": "本は私たちの生活の一部です。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Even a few minutes can be useful.",
                  "ja": "数分でも役立つことがあります。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Reading helps us learn.",
              "ja": "読書は学習の助けになります。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "We can learn new words.",
                  "ja": "新しい単語を学べます。"
                },
                {
                  "en": "We can learn about other places.",
                  "ja": "ほかの場所について学べます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, we can write down a new word from a story.",
                  "ja": "例えば、物語で出会った新しい単語を書き留められます。"
                },
                {
                  "en": "For example, a book about animals can teach us about forests.",
                  "ja": "例えば、動物の本から森林について学べます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, we can write down a new word from a story.",
                  "ja": "例えば、物語で出会った新しい単語を書き留められます。"
                }
              ],
              [
                {
                  "en": "For example, a book about animals can teach us about forests.",
                  "ja": "例えば、動物の本から森林について学べます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Daily reading is a good habit.",
              "ja": "毎日の読書はよい習慣です。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "So,",
                  "ja": "したがって、"
                },
                {
                  "en": "In short,",
                  "ja": "要するに、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Students can start with a short book.",
                  "ja": "生徒は短い本から始められます。"
                }
              ]
            }
          }
        ]
      },
      {
        "title": "Keeping a diary",
        "ja": "日記を書くこと",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Students should try keeping a diary.",
              "ja": "生徒は日記をつけてみるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "Do you write about your day?",
                  "ja": "一日について書きますか。",
                  "label": "Question"
                },
                {
                  "en": "Every day brings new experiences.",
                  "ja": "毎日新しい経験があります。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "A diary can be very short.",
                  "ja": "日記はとても短くても構いません。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Writing a diary helps us learn.",
              "ja": "日記を書くことは学習の助けになります。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "We can practice using new words.",
                  "ja": "新しい単語を使う練習ができます。"
                },
                {
                  "en": "We can remember important events.",
                  "ja": "大切な出来事を覚えておけます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, we can use a new English word in one sentence.",
                  "ja": "例えば、新しい英単語を一文で使えます。"
                },
                {
                  "en": "For example, we can write about a school trip.",
                  "ja": "例えば、学校の旅行について書けます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, we can use a new English word in one sentence.",
                  "ja": "例えば、新しい英単語を一文で使えます。"
                }
              ],
              [
                {
                  "en": "For example, we can write about a school trip.",
                  "ja": "例えば、学校の旅行について書けます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Keeping a diary is a good habit.",
              "ja": "日記をつけることはよい習慣です。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "So,",
                  "ja": "したがって、"
                },
                {
                  "en": "In short,",
                  "ja": "要するに、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Students can write a few lines each night.",
                  "ja": "生徒は毎晩数行書けます。"
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "essay-a1-03",
    "level": "A1",
    "genre": "健康・生活習慣",
    "skill": "主張・理由・具体例・まとめ",
    "pattern": "Opinion → Reason → Example → Conclusion",
    "articles": [
      {
        "title": "Getting enough sleep",
        "ja": "十分な睡眠",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Students need enough sleep.",
              "ja": "生徒には十分な睡眠が必要です。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "Do you feel tired in class?",
                  "ja": "授業中に疲れを感じますか。",
                  "label": "Question"
                },
                {
                  "en": "School days are often busy.",
                  "ja": "学校での一日は忙しいことがよくあります。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Our bodies need time to rest.",
                  "ja": "体には休息の時間が必要です。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Sleep helps us study.",
              "ja": "睡眠は勉強の助けになります。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "It helps us pay attention.",
                  "ja": "注意を向ける助けになります。"
                },
                {
                  "en": "It helps us feel ready for the day.",
                  "ja": "一日の準備を整える助けになります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, we can listen carefully to our teacher after a good night's sleep.",
                  "ja": "例えば、よく眠った後は先生の話を注意深く聞けます。"
                },
                {
                  "en": "For example, going to bed early can make getting up easier.",
                  "ja": "例えば、早く寝ると起きやすくなることがあります。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, we can listen carefully to our teacher after a good night's sleep.",
                  "ja": "例えば、よく眠った後は先生の話を注意深く聞けます。"
                }
              ],
              [
                {
                  "en": "For example, going to bed early can make getting up easier.",
                  "ja": "例えば、早く寝ると起きやすくなることがあります。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Enough sleep is important for students.",
              "ja": "十分な睡眠は生徒にとって大切です。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "So,",
                  "ja": "したがって、"
                },
                {
                  "en": "In short,",
                  "ja": "要するに、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Students can try going to bed at the same time each night.",
                  "ja": "生徒は毎晩同じ時刻に寝るようにできます。"
                }
              ]
            }
          }
        ]
      },
      {
        "title": "Taking short breaks",
        "ja": "短い休憩",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Students should take short breaks when they study.",
              "ja": "生徒は勉強中に短い休憩を取るべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "Do you study for a long time without a break?",
                  "ja": "休憩せず長時間勉強しますか。",
                  "label": "Question"
                },
                {
                  "en": "Studying takes energy.",
                  "ja": "勉強にはエネルギーが必要です。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "We need time to rest during the day, too.",
                  "ja": "日中にも休息の時間が必要です。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Breaks help us study better.",
              "ja": "休憩はよりよく勉強する助けになります。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "They help us rest our eyes.",
                  "ja": "目を休める助けになります。"
                },
                {
                  "en": "They can help us feel ready to work again.",
                  "ja": "再び勉強する準備を整える助けになります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, we can look away from our screens for a few minutes.",
                  "ja": "例えば、数分間画面から目を離せます。"
                },
                {
                  "en": "For example, we can stretch before starting the next task.",
                  "ja": "例えば、次の課題を始める前に体を伸ばせます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, we can look away from our screens for a few minutes.",
                  "ja": "例えば、数分間画面から目を離せます。"
                }
              ],
              [
                {
                  "en": "For example, we can stretch before starting the next task.",
                  "ja": "例えば、次の課題を始める前に体を伸ばせます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Short breaks can be useful.",
              "ja": "短い休憩は役に立つことがあります。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "So,",
                  "ja": "したがって、"
                },
                {
                  "en": "In short,",
                  "ja": "要するに、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Students can plan breaks between tasks.",
                  "ja": "生徒は課題の間に休憩を計画できます。"
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "essay-a1-04",
    "level": "A1",
    "genre": "環境・資源",
    "skill": "主張・理由・具体例・まとめ",
    "pattern": "Opinion → Reason → Example → Conclusion",
    "articles": [
      {
        "title": "Using less plastic",
        "ja": "プラスチックを減らすこと",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "We should use less plastic when we can.",
              "ja": "できるときにはプラスチックの使用を減らすべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "How much plastic do you use each day?",
                  "ja": "毎日どれだけプラスチックを使いますか。",
                  "label": "Question"
                },
                {
                  "en": "Plastic is useful in daily life.",
                  "ja": "プラスチックは日常生活で便利です。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Some plastic items are used only once.",
                  "ja": "一度しか使われないプラスチック製品もあります。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Small choices can reduce waste.",
              "ja": "小さな選択でごみを減らせます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "We can use the same bag many times.",
                  "ja": "同じ袋を何度も使えます。"
                },
                {
                  "en": "We can choose things that last longer.",
                  "ja": "より長持ちするものを選べます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, we can take a cloth bag to a shop.",
                  "ja": "例えば、布の袋を店に持っていけます。"
                },
                {
                  "en": "For example, we can carry a bottle instead of buying a new one every day.",
                  "ja": "例えば、毎日新しいボトルを買う代わりに水筒を持ち歩けます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, we can take a cloth bag to a shop.",
                  "ja": "例えば、布の袋を店に持っていけます。"
                }
              ],
              [
                {
                  "en": "For example, we can carry a bottle instead of buying a new one every day.",
                  "ja": "例えば、毎日新しいボトルを買う代わりに水筒を持ち歩けます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Using less plastic can help the environment.",
              "ja": "プラスチックの使用を減らすことは環境の助けになります。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "So,",
                  "ja": "したがって、"
                },
                {
                  "en": "In short,",
                  "ja": "要するに、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Families can start with one small change.",
                  "ja": "家庭では小さな変化一つから始められます。"
                }
              ]
            }
          }
        ]
      },
      {
        "title": "Saving paper",
        "ja": "紙の節約",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "We should avoid wasting paper.",
              "ja": "紙を無駄にすることを避けるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "How much paper do you use at school?",
                  "ja": "学校でどれだけ紙を使いますか。",
                  "label": "Question"
                },
                {
                  "en": "Paper is important for learning.",
                  "ja": "紙は学習に大切です。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "We do not need a new sheet for every task.",
                  "ja": "すべての課題に新しい紙が必要なわけではありません。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Small choices can save paper.",
              "ja": "小さな選択で紙を節約できます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "We can use both sides of a sheet.",
                  "ja": "紙の両面を使えます。"
                },
                {
                  "en": "We can share some information without printing it.",
                  "ja": "印刷せずに情報を共有できます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, we can practice writing on the back of old worksheets.",
                  "ja": "例えば、古いプリントの裏に書く練習ができます。"
                },
                {
                  "en": "For example, a teacher can show a short notice on a screen.",
                  "ja": "例えば、先生は短い連絡を画面に表示できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, we can practice writing on the back of old worksheets.",
                  "ja": "例えば、古いプリントの裏に書く練習ができます。"
                }
              ],
              [
                {
                  "en": "For example, a teacher can show a short notice on a screen.",
                  "ja": "例えば、先生は短い連絡を画面に表示できます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Saving paper is a useful habit.",
              "ja": "紙を節約することは役立つ習慣です。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "So,",
                  "ja": "したがって、"
                },
                {
                  "en": "In short,",
                  "ja": "要するに、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Classes can check how they use paper.",
                  "ja": "クラスは紙の使い方を確認できます。"
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "essay-a1-05",
    "level": "A1",
    "genre": "人間関係・地域",
    "skill": "主張・理由・具体例・まとめ",
    "pattern": "Opinion → Reason → Example → Conclusion",
    "articles": [
      {
        "title": "Helping new classmates",
        "ja": "新しいクラスメートへの支援",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Students should help new classmates.",
              "ja": "生徒は新しいクラスメートを助けるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "How did you feel on your first day at school?",
                  "ja": "学校の初日にどう感じましたか。",
                  "label": "Question"
                },
                {
                  "en": "A new school can feel unfamiliar.",
                  "ja": "新しい学校は慣れない場所に感じられることがあります。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Small acts of kindness can help.",
                  "ja": "小さな親切が役立ちます。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Kindness can make school life easier.",
              "ja": "親切は学校生活をより楽にできます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "We can help new students find places.",
                  "ja": "新しい生徒が場所を見つけるのを助けられます。"
                },
                {
                  "en": "We can help them feel welcome.",
                  "ja": "歓迎されていると感じる助けになれます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, we can show them the library.",
                  "ja": "例えば、図書館を案内できます。"
                },
                {
                  "en": "For example, we can invite them to eat lunch with us.",
                  "ja": "例えば、一緒に昼食を食べようと誘えます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, we can show them the library.",
                  "ja": "例えば、図書館を案内できます。"
                }
              ],
              [
                {
                  "en": "For example, we can invite them to eat lunch with us.",
                  "ja": "例えば、一緒に昼食を食べようと誘えます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Helping others makes school friendlier.",
              "ja": "他の人を助けると学校はより親しみやすくなります。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "So,",
                  "ja": "したがって、"
                },
                {
                  "en": "In short,",
                  "ja": "要するに、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Everyone can say hello to a new classmate.",
                  "ja": "誰でも新しいクラスメートに挨拶できます。"
                }
              ]
            }
          }
        ]
      },
      {
        "title": "Helping neighbors",
        "ja": "近所の人への支援",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "We should help our neighbors when we can.",
              "ja": "できるときには近所の人を助けるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "Do you know your neighbors?",
                  "ja": "近所の人を知っていますか。",
                  "label": "Question"
                },
                {
                  "en": "People live near one another in many towns.",
                  "ja": "多くの町では人々が近くに住んでいます。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Small acts can build good relationships.",
                  "ja": "小さな行動でよい関係を築けます。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Kindness can make daily life easier.",
              "ja": "親切は日常生活をより楽にできます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "We can help people with simple tasks.",
                  "ja": "簡単な作業を手伝えます。"
                },
                {
                  "en": "We can help people feel less alone.",
                  "ja": "人が孤独を感じにくくなる助けになれます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, we can carry a light bag for someone who asks for help.",
                  "ja": "例えば、助けを求める人の軽い袋を運べます。"
                },
                {
                  "en": "For example, we can greet an older neighbor on our way home.",
                  "ja": "例えば、帰宅途中に年上の近所の人に挨拶できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, we can carry a light bag for someone who asks for help.",
                  "ja": "例えば、助けを求める人の軽い袋を運べます。"
                }
              ],
              [
                {
                  "en": "For example, we can greet an older neighbor on our way home.",
                  "ja": "例えば、帰宅途中に年上の近所の人に挨拶できます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Helping neighbors can bring people closer.",
              "ja": "近所の人を助けると人々の距離が縮まります。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "So,",
                  "ja": "したがって、"
                },
                {
                  "en": "In short,",
                  "ja": "要するに、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "We can start by being friendly.",
                  "ja": "親しみやすく接することから始められます。"
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "essay-a2-02",
    "level": "A2",
    "genre": "学校・協働",
    "skill": "主張・根拠・具体例・提案",
    "pattern": "Opinion → Reason → Example → Conclusion",
    "articles": [
      {
        "title": "Group work in class",
        "ja": "授業でのグループ活動",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Schools should give students opportunities to work in groups.",
              "ja": "学校は生徒にグループで取り組む機会を与えるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "What can students learn from each other?",
                  "ja": "生徒は互いに何を学べるでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Many tasks can be done alone or in groups.",
                  "ja": "多くの課題は一人でもグループでも行えます。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Working with others requires clear roles.",
                  "ja": "他の人と取り組むには明確な役割が必要です。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Group work can improve communication skills.",
              "ja": "グループ活動はコミュニケーション能力を向上させられます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Students learn to explain their ideas clearly.",
                  "ja": "生徒は考えを明確に説明することを学びます。"
                },
                {
                  "en": "Students can learn to listen to different opinions.",
                  "ja": "生徒は異なる意見を聞くことを学べます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, each member can explain one possible solution to a problem.",
                  "ja": "例えば、各メンバーが問題の解決策を一つ説明できます。"
                },
                {
                  "en": "For instance, a group can discuss two plans before making a decision.",
                  "ja": "例えば、グループは決定前に二つの案を話し合えます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, each member can explain one possible solution to a problem.",
                  "ja": "例えば、各メンバーが問題の解決策を一つ説明できます。"
                }
              ],
              [
                {
                  "en": "For instance, a group can discuss two plans before making a decision.",
                  "ja": "例えば、グループは決定前に二つの案を話し合えます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Group work can prepare students for future teamwork.",
              "ja": "グループ活動は将来の協働への準備になります。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Teachers should make sure everyone has a role.",
                  "ja": "先生は全員に役割があるようにすべきです。"
                }
              ]
            }
          }
        ]
      },
      {
        "title": "School club activities",
        "ja": "部活動",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Schools should offer a variety of club activities.",
              "ja": "学校は多様な部活動を提供すべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "What skills can students gain outside lessons?",
                  "ja": "生徒は授業外でどんな技能を得られるでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "School clubs bring students with shared interests together.",
                  "ja": "部活動は共通の関心を持つ生徒を集めます。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Club members often work toward a shared goal.",
                  "ja": "部員は共通の目標に向かって取り組むことがよくあります。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Club activities can develop teamwork skills.",
              "ja": "部活動は協働の技能を育てられます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Members learn to share responsibilities.",
                  "ja": "部員は責任を分担することを学びます。"
                },
                {
                  "en": "Members can learn to respect different strengths.",
                  "ja": "部員は互いの異なる強みを尊重することを学べます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, students can take turns preparing equipment for practice.",
                  "ja": "例えば、生徒は交代で練習用具を準備できます。"
                },
                {
                  "en": "For instance, a music club can give members different parts in a performance.",
                  "ja": "例えば、音楽部は演奏で部員に異なるパートを割り当てられます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, students can take turns preparing equipment for practice.",
                  "ja": "例えば、生徒は交代で練習用具を準備できます。"
                }
              ],
              [
                {
                  "en": "For instance, a music club can give members different parts in a performance.",
                  "ja": "例えば、音楽部は演奏で部員に異なるパートを割り当てられます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Club activities can teach useful skills beyond the classroom.",
              "ja": "部活動は授業外で役立つ技能を教えられます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Schools should also respect students' need for rest.",
                  "ja": "学校は生徒の休息の必要性も尊重すべきです。"
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "essay-a2-03",
    "level": "A2",
    "genre": "国際交流・文化",
    "skill": "主張・根拠・具体例・提案",
    "pattern": "Opinion → Reason → Example → Conclusion",
    "articles": [
      {
        "title": "Learning foreign languages",
        "ja": "外国語学習",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Students should study foreign languages.",
              "ja": "生徒は外国語を学ぶべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "What happens when we speak another language?",
                  "ja": "別の言語を話すと何が起こるでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "People around the world speak many languages.",
                  "ja": "世界の人々は多くの言語を話します。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Language learning is not only about passing tests.",
                  "ja": "語学学習は試験に合格することだけではありません。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Language learning can help us understand other people.",
              "ja": "語学学習は他の人々を理解する助けになります。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "We can communicate with people from different countries.",
                  "ja": "異なる国の人々と意思疎通できます。"
                },
                {
                  "en": "We can discover new ways of seeing the world.",
                  "ja": "世界の新しい見方を発見できます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, students can ask an exchange partner about school life.",
                  "ja": "例えば、生徒は交流相手に学校生活について尋ねられます。"
                },
                {
                  "en": "For instance, a class can compare greetings in different languages.",
                  "ja": "例えば、クラスで異なる言語の挨拶を比較できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, students can ask an exchange partner about school life.",
                  "ja": "例えば、生徒は交流相手に学校生活について尋ねられます。"
                }
              ],
              [
                {
                  "en": "For instance, a class can compare greetings in different languages.",
                  "ja": "例えば、クラスで異なる言語の挨拶を比較できます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Studying languages can broaden our understanding of the world.",
              "ja": "語学学習は世界への理解を広げられます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Students should look for chances to use the languages they learn.",
                  "ja": "生徒は学んだ言語を使う機会を探すべきです。"
                }
              ]
            }
          }
        ]
      },
      {
        "title": "Learning about other cultures",
        "ja": "異文化理解",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Schools should teach students about other cultures.",
              "ja": "学校は生徒に異文化について教えるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "How do people celebrate special days around the world?",
                  "ja": "世界の人々は特別な日をどのように祝うでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Different communities have different traditions.",
                  "ja": "地域によって異なる伝統があります。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Understanding those traditions takes curiosity and respect.",
                  "ja": "それらの伝統を理解するには好奇心と敬意が必要です。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Cultural learning can reduce misunderstandings.",
              "ja": "文化を学ぶことで誤解を減らせます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Students can learn why people follow different customs.",
                  "ja": "生徒は人々が異なる習慣に従う理由を学べます。"
                },
                {
                  "en": "Students can learn to question their own assumptions.",
                  "ja": "生徒は自分の思い込みを問い直すことを学べます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, a class can explore how families celebrate festivals.",
                  "ja": "例えば、クラスは家庭が祭りをどう祝うか調べられます。"
                },
                {
                  "en": "For instance, students can ask a partner abroad about a common stereotype.",
                  "ja": "例えば、生徒は外国の交流相手に一般的な固定観念について尋ねられます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, a class can explore how families celebrate festivals.",
                  "ja": "例えば、クラスは家庭が祭りをどう祝うか調べられます。"
                }
              ],
              [
                {
                  "en": "For instance, students can ask a partner abroad about a common stereotype.",
                  "ja": "例えば、生徒は外国の交流相手に一般的な固定観念について尋ねられます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Learning about cultures can encourage mutual respect.",
              "ja": "文化を学ぶことは相互の尊重を促せます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Students should ask questions without judging unfamiliar customs.",
                  "ja": "生徒は慣れない習慣を決めつけず質問すべきです。"
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "essay-a2-04",
    "level": "A2",
    "genre": "地域・防災",
    "skill": "主張・根拠・具体例・提案",
    "pattern": "Opinion → Reason → Example → Conclusion",
    "articles": [
      {
        "title": "Preparing for disasters",
        "ja": "災害への備え",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Schools should teach students how to prepare for disasters.",
              "ja": "学校は生徒に災害への備え方を教えるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "What would you do if a disaster happened at school?",
                  "ja": "学校で災害が起きたらどうしますか。",
                  "label": "Question"
                },
                {
                  "en": "Disasters can interrupt our daily lives.",
                  "ja": "災害は日常生活を中断させることがあります。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Preparation can help people respond more calmly.",
                  "ja": "備えは人々がより落ち着いて対応する助けになります。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Disaster education can help students make safer decisions.",
              "ja": "防災教育は生徒がより安全な判断をする助けになります。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Students can learn where to find reliable information.",
                  "ja": "生徒は信頼できる情報の入手先を学べます。"
                },
                {
                  "en": "Students can learn to plan with their families.",
                  "ja": "生徒は家族と計画することを学べます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, they can practice finding official emergency notices.",
                  "ja": "例えば、公的な緊急情報を探す練習ができます。"
                },
                {
                  "en": "For instance, families can agree on how to contact each other in an emergency.",
                  "ja": "例えば、家庭で緊急時の連絡方法を決められます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, they can practice finding official emergency notices.",
                  "ja": "例えば、公的な緊急情報を探す練習ができます。"
                }
              ],
              [
                {
                  "en": "For instance, families can agree on how to contact each other in an emergency.",
                  "ja": "例えば、家庭で緊急時の連絡方法を決められます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Disaster education can make communities better prepared.",
              "ja": "防災教育は地域の備えを充実させられます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Schools should review their plans regularly.",
                  "ja": "学校は計画を定期的に見直すべきです。"
                }
              ]
            }
          }
        ]
      },
      {
        "title": "Road safety",
        "ja": "交通安全",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Schools should teach students about road safety.",
              "ja": "学校は生徒に交通安全について教えるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "How can students travel to school more safely?",
                  "ja": "生徒はどうすればより安全に通学できるでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Many students walk or cycle to school.",
                  "ja": "多くの生徒は歩いたり自転車で通学したりします。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Safe travel depends on careful decisions and good road design.",
                  "ja": "安全な移動には慎重な判断と道路設計が重要です。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Road safety education can help students recognize risks.",
              "ja": "交通安全教育は生徒が危険を認識する助けになります。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Students can learn to notice dangerous places.",
                  "ja": "生徒は危険な場所に気づくことを学べます。"
                },
                {
                  "en": "Students can learn to make careful plans.",
                  "ja": "生徒は慎重に計画することを学べます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, a class can identify busy crossings on a map.",
                  "ja": "例えば、クラスで交通量の多い横断場所を地図上で確認できます。"
                },
                {
                  "en": "For instance, families can discuss a safer route to school.",
                  "ja": "例えば、家庭でより安全な通学路を話し合えます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, a class can identify busy crossings on a map.",
                  "ja": "例えば、クラスで交通量の多い横断場所を地図上で確認できます。"
                }
              ],
              [
                {
                  "en": "For instance, families can discuss a safer route to school.",
                  "ja": "例えば、家庭でより安全な通学路を話し合えます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Road safety education can support safer travel.",
              "ja": "交通安全教育はより安全な移動を支援できます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Schools and communities should work together on safe routes.",
                  "ja": "学校と地域は安全な経路づくりに協力すべきです。"
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "essay-a2-05",
    "level": "A2",
    "genre": "食料・消費",
    "skill": "主張・根拠・具体例・提案",
    "pattern": "Opinion → Reason → Example → Conclusion",
    "articles": [
      {
        "title": "Reducing food waste",
        "ja": "食品ロス削減",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Families should try to reduce food waste.",
              "ja": "家庭は食品ロスを減らすよう努めるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "How much food is thrown away in our homes?",
                  "ja": "家庭ではどれだけ食べ物が捨てられているでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Food takes time and resources to produce.",
                  "ja": "食べ物を生産するには時間と資源が必要です。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Careful planning can reduce unnecessary waste.",
                  "ja": "慎重な計画は不要な廃棄を減らせます。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Planning meals can help families waste less food.",
              "ja": "食事の計画は家庭が食品ロスを減らす助けになります。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "People can buy only what they need.",
                  "ja": "必要なものだけを買えます。"
                },
                {
                  "en": "People can use leftover food safely.",
                  "ja": "残った食べ物を安全に活用できます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, a family can check its refrigerator before shopping.",
                  "ja": "例えば、買い物前に冷蔵庫を確認できます。"
                },
                {
                  "en": "For instance, a family can plan a meal using safely stored cooked vegetables.",
                  "ja": "例えば、安全に保存した調理済みの野菜を使う食事を計画できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, a family can check its refrigerator before shopping.",
                  "ja": "例えば、買い物前に冷蔵庫を確認できます。"
                }
              ],
              [
                {
                  "en": "For instance, a family can plan a meal using safely stored cooked vegetables.",
                  "ja": "例えば、安全に保存した調理済みの野菜を使う食事を計画できます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Reducing food waste can save resources and money.",
              "ja": "食品ロスを減らすと資源とお金を節約できます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Families can start by planning one week's meals.",
                  "ja": "家庭は一週間の食事計画から始められます。"
                }
              ]
            }
          }
        ]
      },
      {
        "title": "Buying clothes carefully",
        "ja": "衣服を慎重に買うこと",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "People should think carefully before buying clothes.",
              "ja": "人々は服を買う前によく考えるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "Do we need every piece of clothing we buy?",
                  "ja": "買う服はすべて必要でしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Clothing production uses materials and energy.",
                  "ja": "衣服の生産には材料とエネルギーを使います。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Shopping habits can affect the amount of waste we create.",
                  "ja": "買い物の習慣は生み出すごみの量に影響します。"
                }
              ]
            }
          },
          {
            "section": "Body",
            "base": {
              "en": "Careful shopping can reduce unnecessary purchases.",
              "ja": "慎重な買い物は不要な購入を減らせます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "People can buy only what they need.",
                  "ja": "必要なものだけを買えます。"
                },
                {
                  "en": "People can choose clothes that they will use for longer.",
                  "ja": "長く使う衣服を選べます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, someone can check their closet before going shopping.",
                  "ja": "例えば、買い物前にクローゼットを確認できます。"
                },
                {
                  "en": "For instance, a shopper can choose a durable jacket that suits several seasons.",
                  "ja": "例えば、複数の季節に適した丈夫な上着を選べます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, someone can check their closet before going shopping.",
                  "ja": "例えば、買い物前にクローゼットを確認できます。"
                }
              ],
              [
                {
                  "en": "For instance, a shopper can choose a durable jacket that suits several seasons.",
                  "ja": "例えば、複数の季節に適した丈夫な上着を選べます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Careful shopping can reduce waste and save money.",
              "ja": "慎重な買い物はごみを減らしお金を節約できます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "People can repair usable clothing before replacing it.",
                  "ja": "人々は使える衣服を買い替える前に修理できます。"
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "essay-b1-02",
    "level": "B1",
    "genre": "環境・エネルギー",
    "skill": "主張・根拠・具体例・提案",
    "pattern": "Hook → Thesis → Three supporting points → Conclusion",
    "articles": [
      {
        "title": "Renewable energy in communities",
        "ja": "地域の再生可能エネルギー",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Communities should expand the use of renewable energy where it is practical.",
              "ja": "地域は実行可能な場所で再生可能エネルギーの利用を広げるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "How can communities meet their energy needs with less environmental impact?",
                  "ja": "地域は環境負荷を抑えてどうエネルギー需要を満たせるでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Energy choices affect both the environment and daily life.",
                  "ja": "エネルギーの選択は環境と日常生活の両方に影響します。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Local projects need to consider costs, reliability and environmental benefits.",
                  "ja": "地域の事業は費用、安定性、環境面の利点を考慮する必要があります。"
                }
              ]
            }
          },
          {
            "section": "Body 1",
            "base": {
              "en": "First, renewable energy can reduce reliance on fossil fuels.",
              "ja": "第一に、再生可能エネルギーは化石燃料への依存を減らせます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Local generation can replace some electricity produced from fossil fuels.",
                  "ja": "地域での発電は化石燃料による電力の一部を代替できます。"
                },
                {
                  "en": "Energy sources can be diversified according to local conditions.",
                  "ja": "地域の条件に応じてエネルギー源を多様化できます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, solar panels on public buildings can supply some daytime electricity.",
                  "ja": "例えば、公共施設の太陽光パネルは日中の電力の一部を供給できます。"
                },
                {
                  "en": "For instance, a coastal area could study whether wind power is suitable.",
                  "ja": "例えば、沿岸地域は風力発電が適しているか調査できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, solar panels on public buildings can supply some daytime electricity.",
                  "ja": "例えば、公共施設の太陽光パネルは日中の電力の一部を供給できます。"
                }
              ],
              [
                {
                  "en": "For instance, a coastal area could study whether wind power is suitable.",
                  "ja": "例えば、沿岸地域は風力発電が適しているか調査できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 2",
            "base": {
              "en": "Second, local projects can create learning opportunities.",
              "ja": "第二に、地域の事業は学習機会を生み出せます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Students can examine real data about energy use.",
                  "ja": "生徒はエネルギー利用の実際のデータを調べられます。"
                },
                {
                  "en": "Residents can discuss the advantages and limitations of different systems.",
                  "ja": "住民は各方式の利点と限界を話し合えます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, a class could compare solar output on sunny and cloudy days.",
                  "ja": "例えば、晴れの日と曇りの日の太陽光発電量を比較できます。"
                },
                {
                  "en": "For instance, a community meeting could compare installation costs and expected output.",
                  "ja": "例えば、地域の会議で設置費用と予想発電量を比較できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, a class could compare solar output on sunny and cloudy days.",
                  "ja": "例えば、晴れの日と曇りの日の太陽光発電量を比較できます。"
                }
              ],
              [
                {
                  "en": "For instance, a community meeting could compare installation costs and expected output.",
                  "ja": "例えば、地域の会議で設置費用と予想発電量を比較できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 3",
            "base": {
              "en": "Finally, careful planning can address reliability concerns.",
              "ja": "最後に、慎重な計画で供給の安定性への懸念に対処できます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Solar and wind output varies with weather conditions.",
                  "ja": "太陽光と風力の発電量は天候によって変動します。"
                },
                {
                  "en": "Energy demand and supply need to be considered together.",
                  "ja": "エネルギー需要と供給を一緒に考慮する必要があります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, planners can examine storage options for periods of low output.",
                  "ja": "例えば、発電量が少ない時期の蓄電方法を検討できます。"
                },
                {
                  "en": "For instance, a public building could schedule flexible energy use during suitable hours.",
                  "ja": "例えば、公共施設が適した時間帯に柔軟な電力利用を計画できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, planners can examine storage options for periods of low output.",
                  "ja": "例えば、発電量が少ない時期の蓄電方法を検討できます。"
                }
              ],
              [
                {
                  "en": "For instance, a public building could schedule flexible energy use during suitable hours.",
                  "ja": "例えば、公共施設が適した時間帯に柔軟な電力利用を計画できます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Renewable energy can benefit communities when projects are carefully planned.",
              "ja": "慎重に計画すれば再生可能エネルギーは地域に利益をもたらせます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Local authorities should compare feasible options and consult residents.",
                  "ja": "自治体は実行可能な選択肢を比較し住民と協議すべきです。"
                }
              ]
            }
          }
        ]
      },
      {
        "title": "Energy conservation at school",
        "ja": "学校での省エネルギー",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Schools should adopt practical energy-saving measures.",
              "ja": "学校は実践的な省エネ対策を導入すべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "How can schools use less energy without harming learning?",
                  "ja": "学校は学習を損なわずにどうエネルギーを減らせるでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Schools need energy for lighting, heating and equipment.",
                  "ja": "学校は照明、暖房、機器にエネルギーを必要とします。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Energy-saving measures must also protect comfort and safety.",
                  "ja": "省エネ対策は快適さと安全も守らなければなりません。"
                }
              ]
            }
          },
          {
            "section": "Body 1",
            "base": {
              "en": "First, energy conservation can reduce unnecessary demand.",
              "ja": "第一に、省エネルギーは不要な需要を減らせます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Unused equipment sometimes consumes electricity unnecessarily.",
                  "ja": "使われていない機器が不要に電力を消費することがあります。"
                },
                {
                  "en": "Efficient equipment can provide the same service using less energy.",
                  "ja": "効率的な機器はより少ないエネルギーで同じサービスを提供できます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, a school can switch off unused classroom lights.",
                  "ja": "例えば、使用していない教室の照明を消せます。"
                },
                {
                  "en": "For instance, a school could assess the benefits of efficient lighting.",
                  "ja": "例えば、効率的な照明の利点を評価できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, a school can switch off unused classroom lights.",
                  "ja": "例えば、使用していない教室の照明を消せます。"
                }
              ],
              [
                {
                  "en": "For instance, a school could assess the benefits of efficient lighting.",
                  "ja": "例えば、効率的な照明の利点を評価できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 2",
            "base": {
              "en": "Second, school projects can create learning opportunities.",
              "ja": "第二に、学校の事業は学習機会を生み出せます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Students can examine how their daily habits affect energy use.",
                  "ja": "生徒は日々の習慣がエネルギー利用にどう影響するか調べられます。"
                },
                {
                  "en": "Students can learn to evaluate evidence before proposing changes.",
                  "ja": "生徒は変更を提案する前に根拠を評価することを学べます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, a class could compare electricity use on different school days.",
                  "ja": "例えば、異なる登校日の電力使用量を比較できます。"
                },
                {
                  "en": "For instance, they could compare energy use before and after a lighting change.",
                  "ja": "例えば、照明の変更前後のエネルギー利用を比較できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, a class could compare electricity use on different school days.",
                  "ja": "例えば、異なる登校日の電力使用量を比較できます。"
                }
              ],
              [
                {
                  "en": "For instance, they could compare energy use before and after a lighting change.",
                  "ja": "例えば、照明の変更前後のエネルギー利用を比較できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 3",
            "base": {
              "en": "Finally, careful planning can protect students' well-being.",
              "ja": "最後に、慎重な計画は生徒の心身の健康を守れます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Saving energy should not create unsafe classroom temperatures.",
                  "ja": "省エネは教室を危険な温度にしてはなりません。"
                },
                {
                  "en": "Different rooms may have different needs.",
                  "ja": "部屋ごとに異なる必要性がある場合があります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, schools should maintain safe conditions during hot weather.",
                  "ja": "例えば、暑い天候では安全な環境を維持すべきです。"
                },
                {
                  "en": "For instance, a laboratory may require ventilation even when energy use is a concern.",
                  "ja": "例えば、エネルギー利用が懸念されても実験室は換気を必要とする場合があります。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, schools should maintain safe conditions during hot weather.",
                  "ja": "例えば、暑い天候では安全な環境を維持すべきです。"
                }
              ],
              [
                {
                  "en": "For instance, a laboratory may require ventilation even when energy use is a concern.",
                  "ja": "例えば、エネルギー利用が懸念されても実験室は換気を必要とする場合があります。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Energy conservation can benefit schools when measures are carefully planned.",
              "ja": "慎重に計画すれば省エネルギーは学校に利益をもたらせます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Schools should measure results while protecting learning conditions.",
                  "ja": "学校は学習環境を守りながら成果を測定すべきです。"
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "essay-b1-03",
    "level": "B1",
    "genre": "福祉・多様性",
    "skill": "主張・根拠・具体例・提案",
    "pattern": "Hook → Thesis → Three supporting points → Conclusion",
    "articles": [
      {
        "title": "Accessible public spaces",
        "ja": "利用しやすい公共空間",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Cities should make public spaces more accessible.",
              "ja": "都市は公共空間をより利用しやすくすべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "Who can use the public spaces in our communities?",
                  "ja": "地域の公共空間を誰が利用できるでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Public facilities serve people with different needs.",
                  "ja": "公共施設は異なるニーズの人々に利用されます。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Accessibility involves physical design as well as clear information.",
                  "ja": "アクセシビリティには物理的な設計と分かりやすい情報が関わります。"
                }
              ]
            }
          },
          {
            "section": "Body 1",
            "base": {
              "en": "First, accessible design can increase independence.",
              "ja": "第一に、利用しやすい設計は自立を促せます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Physical barriers can prevent some people from using facilities alone.",
                  "ja": "物理的な障壁により一人で施設を使えない人がいます。"
                },
                {
                  "en": "Clear routes can help people move confidently.",
                  "ja": "明確な経路は人々が安心して移動する助けになります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, step-free entrances can help wheelchair users enter buildings.",
                  "ja": "例えば、段差のない入口は車椅子利用者の入館を助けます。"
                },
                {
                  "en": "For instance, clear signs can guide visitors through a large station.",
                  "ja": "例えば、分かりやすい標識が大きな駅で利用者を案内できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, step-free entrances can help wheelchair users enter buildings.",
                  "ja": "例えば、段差のない入口は車椅子利用者の入館を助けます。"
                }
              ],
              [
                {
                  "en": "For instance, clear signs can guide visitors through a large station.",
                  "ja": "例えば、分かりやすい標識が大きな駅で利用者を案内できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 2",
            "base": {
              "en": "Second, accessible spaces can support social participation.",
              "ja": "第二に、利用しやすい空間は社会参加を支援できます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "People are more able to join activities when venues meet their needs.",
                  "ja": "会場がニーズを満たすと人々は活動に参加しやすくなります。"
                },
                {
                  "en": "Inclusive facilities can bring people of different ages together.",
                  "ja": "誰もが利用しやすい施設は異なる年齢の人々を集められます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, a community center can provide seating and accessible toilets.",
                  "ja": "例えば、地域の施設は座席や利用しやすいトイレを提供できます。"
                },
                {
                  "en": "For instance, a park can provide paths and resting places for different visitors.",
                  "ja": "例えば、公園は多様な利用者のために通路と休憩場所を設けられます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, a community center can provide seating and accessible toilets.",
                  "ja": "例えば、地域の施設は座席や利用しやすいトイレを提供できます。"
                }
              ],
              [
                {
                  "en": "For instance, a park can provide paths and resting places for different visitors.",
                  "ja": "例えば、公園は多様な利用者のために通路と休憩場所を設けられます。"
                }
              ]
            ]
          },
          {
            "section": "Body 3",
            "base": {
              "en": "Finally, consultation can improve design decisions.",
              "ja": "最後に、協議は設計の判断を改善できます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Users can identify barriers that planners may overlook.",
                  "ja": "利用者は計画者が見落とす障壁を特定できます。"
                },
                {
                  "en": "Feedback can help cities prioritize improvements.",
                  "ja": "意見は都市が改善の優先順位を決める助けになります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, residents with disabilities could review proposed building plans.",
                  "ja": "例えば、障害のある住民が建物の計画案を確認できます。"
                },
                {
                  "en": "For instance, a survey can identify which entrances need improvement first.",
                  "ja": "例えば、調査で最初に改善すべき入口を特定できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, residents with disabilities could review proposed building plans.",
                  "ja": "例えば、障害のある住民が建物の計画案を確認できます。"
                }
              ],
              [
                {
                  "en": "For instance, a survey can identify which entrances need improvement first.",
                  "ja": "例えば、調査で最初に改善すべき入口を特定できます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Accessible public spaces can benefit a wide range of residents.",
              "ja": "利用しやすい公共空間は幅広い住民に利益をもたらせます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Cities should involve users in planning and evaluation.",
                  "ja": "都市は計画と評価に利用者を参加させるべきです。"
                }
              ]
            }
          }
        ]
      },
      {
        "title": "Inclusive school events",
        "ja": "誰もが参加しやすい学校行事",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Schools should make events more inclusive.",
              "ja": "学校は行事をより包摂的にすべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "Who can take part in our school events?",
                  "ja": "学校行事に誰が参加できるでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Students differ in their abilities and circumstances.",
                  "ja": "生徒は能力や状況が異なります。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Inclusive events offer meaningful participation rather than simply identical tasks.",
                  "ja": "包摂的な行事は単に同じ課題ではなく意義のある参加を提供します。"
                }
              ]
            }
          },
          {
            "section": "Body 1",
            "base": {
              "en": "First, flexible arrangements can increase independence.",
              "ja": "第一に、柔軟な取り決めは自立を促せます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Some students need alternative ways to complete activities.",
                  "ja": "活動を完了するために別の方法を必要とする生徒もいます。"
                },
                {
                  "en": "Clear instructions can help students prepare confidently.",
                  "ja": "明確な指示は生徒が安心して準備する助けになります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, students could choose different roles in a school festival.",
                  "ja": "例えば、文化祭で異なる役割を選べます。"
                },
                {
                  "en": "For instance, teachers can share a schedule before an event begins.",
                  "ja": "例えば、行事の開始前に予定表を共有できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, students could choose different roles in a school festival.",
                  "ja": "例えば、文化祭で異なる役割を選べます。"
                }
              ],
              [
                {
                  "en": "For instance, teachers can share a schedule before an event begins.",
                  "ja": "例えば、行事の開始前に予定表を共有できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 2",
            "base": {
              "en": "Second, inclusive events can strengthen relationships.",
              "ja": "第二に、包摂的な行事は人間関係を強化できます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Students can discover strengths that are not visible in ordinary lessons.",
                  "ja": "生徒は普段の授業で見えない強みを発見できます。"
                },
                {
                  "en": "Shared activities can create opportunities for cooperation.",
                  "ja": "共同活動は協力の機会を生み出せます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, a festival team can include students skilled in design or organization.",
                  "ja": "例えば、文化祭のチームはデザインや運営が得意な生徒を含められます。"
                },
                {
                  "en": "For instance, students from different classes could plan an exhibition together.",
                  "ja": "例えば、異なるクラスの生徒が一緒に展示を計画できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, a festival team can include students skilled in design or organization.",
                  "ja": "例えば、文化祭のチームはデザインや運営が得意な生徒を含められます。"
                }
              ],
              [
                {
                  "en": "For instance, students from different classes could plan an exhibition together.",
                  "ja": "例えば、異なるクラスの生徒が一緒に展示を計画できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 3",
            "base": {
              "en": "Finally, consultation can improve event planning.",
              "ja": "最後に、協議は行事計画を改善できます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Students can identify barriers that teachers may overlook.",
                  "ja": "生徒は先生が見落とす障壁を特定できます。"
                },
                {
                  "en": "Feedback can help schools prioritize changes.",
                  "ja": "意見は学校が変更の優先順位を決める助けになります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, organizers could ask participants about difficulties at previous events.",
                  "ja": "例えば、運営者は参加者に過去の行事での困難を尋ねられます。"
                },
                {
                  "en": "For instance, a survey can identify which instructions need to be clearer.",
                  "ja": "例えば、調査でどの指示を明確にすべきか特定できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, organizers could ask participants about difficulties at previous events.",
                  "ja": "例えば、運営者は参加者に過去の行事での困難を尋ねられます。"
                }
              ],
              [
                {
                  "en": "For instance, a survey can identify which instructions need to be clearer.",
                  "ja": "例えば、調査でどの指示を明確にすべきか特定できます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Inclusive events can strengthen the school community.",
              "ja": "包摂的な行事は学校共同体を強化できます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Schools should involve students in planning and evaluation.",
                  "ja": "学校は計画と評価に生徒を参加させるべきです。"
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "essay-b1-04",
    "level": "B1",
    "genre": "観光・地域社会",
    "skill": "主張・根拠・具体例・提案",
    "pattern": "Hook → Thesis → Three supporting points → Conclusion",
    "articles": [
      {
        "title": "Sustainable tourism",
        "ja": "持続可能な観光",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Tourist destinations should focus on sustainable tourism.",
              "ja": "観光地は持続可能な観光に重点を置くべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "How can tourism benefit a town without damaging its local life?",
                  "ja": "観光は地域生活を損なわずにどう町に利益をもたらせるでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Tourism creates opportunities as well as pressures.",
                  "ja": "観光は機会と負担の両方を生み出します。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Successful tourism should consider visitors, residents and the environment.",
                  "ja": "成功する観光は旅行者、住民、環境を考慮すべきです。"
                }
              ]
            }
          },
          {
            "section": "Body 1",
            "base": {
              "en": "First, tourism can support local businesses.",
              "ja": "第一に、観光は地元の事業者を支援できます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Visitors can spend money on locally produced goods and services.",
                  "ja": "旅行者は地元で生産された商品やサービスにお金を使えます。"
                },
                {
                  "en": "Local experiences can encourage longer stays.",
                  "ja": "地域ならではの体験は滞在の長期化を促せます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, a walking tour can introduce visitors to local shops.",
                  "ja": "例えば、徒歩ツアーは旅行者に地元の店を紹介できます。"
                },
                {
                  "en": "For instance, visitors could join a craft workshop during a two-day trip.",
                  "ja": "例えば、二日間の旅行中に工芸体験に参加できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, a walking tour can introduce visitors to local shops.",
                  "ja": "例えば、徒歩ツアーは旅行者に地元の店を紹介できます。"
                }
              ],
              [
                {
                  "en": "For instance, visitors could join a craft workshop during a two-day trip.",
                  "ja": "例えば、二日間の旅行中に工芸体験に参加できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 2",
            "base": {
              "en": "Second, better visitor management can reduce pressure on popular sites.",
              "ja": "第二に、旅行者の管理を改善すると人気の場所への負担を減らせます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Visitors often gather in the same places at the same times.",
                  "ja": "旅行者は同じ場所に同じ時刻に集まることがよくあります。"
                },
                {
                  "en": "Alternative destinations can offer different experiences.",
                  "ja": "別の観光地は異なる体験を提供できます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, timed reservations can spread visits throughout the day.",
                  "ja": "例えば、時間指定の予約で一日を通して訪問を分散できます。"
                },
                {
                  "en": "For instance, a guide could introduce a less crowded cultural site.",
                  "ja": "例えば、ガイドは比較的混雑していない文化施設を紹介できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, timed reservations can spread visits throughout the day.",
                  "ja": "例えば、時間指定の予約で一日を通して訪問を分散できます。"
                }
              ],
              [
                {
                  "en": "For instance, a guide could introduce a less crowded cultural site.",
                  "ja": "例えば、ガイドは比較的混雑していない文化施設を紹介できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 3",
            "base": {
              "en": "Finally, resident feedback can help protect local life.",
              "ja": "最後に、住民の意見は地域生活を守る助けになります。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Residents understand how tourism affects their daily routines.",
                  "ja": "住民は観光が日常生活にどう影響するか理解しています。"
                },
                {
                  "en": "Regular evaluation can reveal unintended consequences.",
                  "ja": "定期的な評価は意図しない結果を明らかにできます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, a meeting can identify concerns about noise near homes.",
                  "ja": "例えば、会議で住宅付近の騒音への懸念を特定できます。"
                },
                {
                  "en": "For instance, a town could track complaints after introducing a new visitor route.",
                  "ja": "例えば、新しい観光経路を導入した後の苦情を記録できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, a meeting can identify concerns about noise near homes.",
                  "ja": "例えば、会議で住宅付近の騒音への懸念を特定できます。"
                }
              ],
              [
                {
                  "en": "For instance, a town could track complaints after introducing a new visitor route.",
                  "ja": "例えば、新しい観光経路を導入した後の苦情を記録できます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Sustainable tourism can balance economic opportunities with local needs.",
              "ja": "持続可能な観光は経済的機会と地域のニーズを両立できます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Destinations should evaluate success using more than visitor numbers.",
                  "ja": "観光地は訪問者数だけでなく他の指標も用いて成果を評価すべきです。"
                }
              ]
            }
          }
        ]
      },
      {
        "title": "Community festivals",
        "ja": "地域の祭り",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Communities should plan festivals with local needs in mind.",
              "ja": "地域は地元のニーズを考慮して祭りを計画すべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "How can a local festival benefit its community?",
                  "ja": "地域の祭りはどう地域に利益をもたらせるでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Festivals can attract visitors and bring residents together.",
                  "ja": "祭りは旅行者を引きつけ住民を集められます。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Organizers must consider economic benefits and the effects on daily life.",
                  "ja": "運営者は経済的利点と日常生活への影響を考慮しなければなりません。"
                }
              ]
            }
          },
          {
            "section": "Body 1",
            "base": {
              "en": "First, festivals can support local businesses.",
              "ja": "第一に、祭りは地元の事業者を支援できます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Local producers can reach people who may not know their products.",
                  "ja": "地元の生産者は商品を知らない人々にも届けられます。"
                },
                {
                  "en": "Cultural activities can encourage visitors to explore the area.",
                  "ja": "文化活動は旅行者が地域を巡ることを促せます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, a festival can provide stalls for local food producers.",
                  "ja": "例えば、祭りは地元の食品生産者に出店場所を提供できます。"
                },
                {
                  "en": "For instance, a festival map could introduce nearby craft shops.",
                  "ja": "例えば、祭りの地図が近くの工芸品店を紹介できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, a festival can provide stalls for local food producers.",
                  "ja": "例えば、祭りは地元の食品生産者に出店場所を提供できます。"
                }
              ],
              [
                {
                  "en": "For instance, a festival map could introduce nearby craft shops.",
                  "ja": "例えば、祭りの地図が近くの工芸品店を紹介できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 2",
            "base": {
              "en": "Second, better event management can reduce pressure on public spaces.",
              "ja": "第二に、行事運営を改善すると公共空間への負担を減らせます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Large crowds can make some routes difficult to use.",
                  "ja": "大勢の人で一部の経路が使いにくくなることがあります。"
                },
                {
                  "en": "A balanced schedule can distribute visitors across different times.",
                  "ja": "バランスの取れた日程は旅行者を異なる時間帯に分散できます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, organizers can plan clear pedestrian routes.",
                  "ja": "例えば、運営者は明確な歩行者経路を計画できます。"
                },
                {
                  "en": "For instance, performances could be scheduled at several times.",
                  "ja": "例えば、演奏を複数の時間に予定できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, organizers can plan clear pedestrian routes.",
                  "ja": "例えば、運営者は明確な歩行者経路を計画できます。"
                }
              ],
              [
                {
                  "en": "For instance, performances could be scheduled at several times.",
                  "ja": "例えば、演奏を複数の時間に予定できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 3",
            "base": {
              "en": "Finally, resident feedback can improve future festivals.",
              "ja": "最後に、住民の意見は今後の祭りを改善できます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Residents know how events affect their daily routines.",
                  "ja": "住民は行事が日常生活にどう影響するか知っています。"
                },
                {
                  "en": "Evaluation can reveal problems that were not expected.",
                  "ja": "評価は予期しなかった問題を明らかにできます。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, organizers could ask residents about noise or transport problems.",
                  "ja": "例えば、運営者は住民に騒音や交通の問題を尋ねられます。"
                },
                {
                  "en": "For instance, a survey after the event could identify difficult access points.",
                  "ja": "例えば、行事後の調査でアクセスしにくい地点を特定できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, organizers could ask residents about noise or transport problems.",
                  "ja": "例えば、運営者は住民に騒音や交通の問題を尋ねられます。"
                }
              ],
              [
                {
                  "en": "For instance, a survey after the event could identify difficult access points.",
                  "ja": "例えば、行事後の調査でアクセスしにくい地点を特定できます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Well-planned festivals can balance economic benefits with local needs.",
              "ja": "よく計画された祭りは経済的利点と地域のニーズを両立できます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Organizers should use feedback to improve the next event.",
                  "ja": "運営者は意見を活用し次の行事を改善すべきです。"
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "essay-b1-05",
    "level": "B1",
    "genre": "科学・情報リテラシー",
    "skill": "主張・根拠・具体例・提案",
    "pattern": "Hook → Thesis → Three supporting points → Conclusion",
    "articles": [
      {
        "title": "Evaluating health information",
        "ja": "健康情報の評価",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Schools should teach students to evaluate health information critically.",
              "ja": "学校は健康情報を批判的に評価することを教えるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "How can we decide whether health information is reliable?",
                  "ja": "健康情報が信頼できるかどう判断できるでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Health advice is easy to find online.",
                  "ja": "健康に関する助言はネットで簡単に見つかります。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Not every claim is supported by strong evidence.",
                  "ja": "すべての主張が強い根拠に支えられているわけではありません。"
                }
              ]
            }
          },
          {
            "section": "Body 1",
            "base": {
              "en": "First, checking sources can help students identify reliable information.",
              "ja": "第一に、情報源の確認は信頼できる情報の特定に役立ちます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "The identity and expertise of an author can matter.",
                  "ja": "著者の身元と専門性は重要な場合があります。"
                },
                {
                  "en": "Information can become outdated as evidence changes.",
                  "ja": "根拠が変化すると情報は古くなることがあります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, students can compare a public health agency's guidance with an anonymous post.",
                  "ja": "例えば、公衆衛生機関の指針と匿名投稿を比較できます。"
                },
                {
                  "en": "For instance, a class could check when an online article was last updated.",
                  "ja": "例えば、ネット記事の最終更新時期を確認できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, students can compare a public health agency's guidance with an anonymous post.",
                  "ja": "例えば、公衆衛生機関の指針と匿名投稿を比較できます。"
                }
              ],
              [
                {
                  "en": "For instance, a class could check when an online article was last updated.",
                  "ja": "例えば、ネット記事の最終更新時期を確認できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 2",
            "base": {
              "en": "Second, students need to distinguish evidence from personal experience.",
              "ja": "第二に、生徒は根拠と個人的経験を区別する必要があります。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "One person's experience may not apply to everyone.",
                  "ja": "一人の経験が全員に当てはまるとは限りません。"
                },
                {
                  "en": "A claim can sound convincing even when its evidence is weak.",
                  "ja": "根拠が弱くても主張が説得力を持つように聞こえることがあります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, students can compare a testimonial with the findings of a study.",
                  "ja": "例えば、体験談と研究結果を比較できます。"
                },
                {
                  "en": "For instance, a class could examine which parts of an advertisement are actually supported.",
                  "ja": "例えば、広告のどの部分に実際に裏付けがあるか調べられます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, students can compare a testimonial with the findings of a study.",
                  "ja": "例えば、体験談と研究結果を比較できます。"
                }
              ],
              [
                {
                  "en": "For instance, a class could examine which parts of an advertisement are actually supported.",
                  "ja": "例えば、広告のどの部分に実際に裏付けがあるか調べられます。"
                }
              ]
            ]
          },
          {
            "section": "Body 3",
            "base": {
              "en": "Finally, recognizing uncertainty can support safer choices.",
              "ja": "最後に、不確実性を認識することはより安全な選択を支えます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Some questions require professional advice rather than online guesses.",
                  "ja": "ネット上の推測ではなく専門家の助言を必要とする問題もあります。"
                },
                {
                  "en": "New evidence may change an earlier conclusion.",
                  "ja": "新しい根拠で以前の結論が変わることがあります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, a student with a health concern can consult a qualified professional.",
                  "ja": "例えば、健康上の懸念がある生徒は資格のある専門家に相談できます。"
                },
                {
                  "en": "For instance, students can compare two reports that acknowledge different levels of uncertainty.",
                  "ja": "例えば、異なる程度の不確実性を認める二つの報告を比較できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, a student with a health concern can consult a qualified professional.",
                  "ja": "例えば、健康上の懸念がある生徒は資格のある専門家に相談できます。"
                }
              ],
              [
                {
                  "en": "For instance, students can compare two reports that acknowledge different levels of uncertainty.",
                  "ja": "例えば、異なる程度の不確実性を認める二つの報告を比較できます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Critical evaluation can help students make informed decisions about health information.",
              "ja": "批判的評価は健康情報について十分な情報に基づく判断を助けます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Schools should teach students to ask what evidence supports a claim.",
                  "ja": "学校はどんな根拠が主張を支えるか問うことを教えるべきです。"
                }
              ]
            }
          }
        ]
      },
      {
        "title": "Evaluating environmental claims",
        "ja": "環境に関する主張の評価",
        "paragraphs": [
          {
            "section": "Introduction",
            "base": {
              "en": "Schools should teach students to evaluate environmental claims critically.",
              "ja": "学校は環境に関する主張を批判的に評価することを教えるべきです。"
            },
            "notice": {
              "role": "hook",
              "position": "prefix",
              "options": [
                {
                  "en": "How can we decide whether a product is truly environmentally friendly?",
                  "ja": "製品が本当に環境に優しいかどう判断できるでしょうか。",
                  "label": "Question"
                },
                {
                  "en": "Environmental claims appear in many advertisements.",
                  "ja": "環境に関する主張は多くの広告に現れます。",
                  "label": "Opening statement"
                }
              ]
            },
            "expand": {
              "role": "background",
              "position": "prefix",
              "options": [
                {
                  "en": "Some claims describe only one aspect of a product.",
                  "ja": "製品の一面だけを説明する主張もあります。"
                }
              ]
            }
          },
          {
            "section": "Body 1",
            "base": {
              "en": "First, checking sources can help students identify reliable information.",
              "ja": "第一に、情報源の確認は信頼できる情報の特定に役立ちます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "The organization making a claim may have its own interests.",
                  "ja": "主張する組織には独自の利害がある場合があります。"
                },
                {
                  "en": "Environmental information can depend on the method of measurement.",
                  "ja": "環境情報は測定方法に左右されることがあります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, students could compare a company's claim with an independent assessment.",
                  "ja": "例えば、企業の主張と独立した評価を比較できます。"
                },
                {
                  "en": "For instance, a class could check how a reported reduction in emissions was calculated.",
                  "ja": "例えば、報告された排出量削減がどう計算されたか確認できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, students could compare a company's claim with an independent assessment.",
                  "ja": "例えば、企業の主張と独立した評価を比較できます。"
                }
              ],
              [
                {
                  "en": "For instance, a class could check how a reported reduction in emissions was calculated.",
                  "ja": "例えば、報告された排出量削減がどう計算されたか確認できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 2",
            "base": {
              "en": "Second, students need to distinguish evidence from general impressions.",
              "ja": "第二に、生徒は根拠と一般的な印象を区別する必要があります。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "An attractive image does not demonstrate environmental benefits.",
                  "ja": "魅力的な画像は環境面の利点を証明しません。"
                },
                {
                  "en": "A product may have benefits in one area and disadvantages in another.",
                  "ja": "製品は一つの面で利点があり別の面で欠点がある場合があります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, students can compare a green label with a measurable claim about packaging.",
                  "ja": "例えば、緑色のラベルと包装に関する測定可能な主張を比較できます。"
                },
                {
                  "en": "For instance, a class could compare durability and the materials used in two products.",
                  "ja": "例えば、二つの製品の耐久性と使用材料を比較できます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, students can compare a green label with a measurable claim about packaging.",
                  "ja": "例えば、緑色のラベルと包装に関する測定可能な主張を比較できます。"
                }
              ],
              [
                {
                  "en": "For instance, a class could compare durability and the materials used in two products.",
                  "ja": "例えば、二つの製品の耐久性と使用材料を比較できます。"
                }
              ]
            ]
          },
          {
            "section": "Body 3",
            "base": {
              "en": "Finally, recognizing uncertainty can support better choices.",
              "ja": "最後に、不確実性の認識はよりよい選択を支えます。"
            },
            "notice": {
              "role": "reason",
              "position": "suffix",
              "options": [
                {
                  "en": "Some environmental impacts depend on how a product is used.",
                  "ja": "製品の使い方によって決まる環境への影響もあります。"
                },
                {
                  "en": "Missing information may prevent a fair comparison.",
                  "ja": "情報の不足は公平な比較を妨げることがあります。"
                }
              ]
            },
            "expand": {
              "role": "example",
              "position": "suffix",
              "options": [
                {
                  "en": "For example, students could examine how repeated use affects the value of a reusable bag.",
                  "ja": "例えば、繰り返し使用が再利用可能な袋の価値にどう影響するか調べられます。"
                },
                {
                  "en": "For instance, learners could list questions that remain unanswered in an advertisement.",
                  "ja": "例えば、広告で答えが示されていない質問を一覧にできます。"
                }
              ]
            },
            "expandByNotice": [
              [
                {
                  "en": "For example, students could examine how repeated use affects the value of a reusable bag.",
                  "ja": "例えば、繰り返し使用が再利用可能な袋の価値にどう影響するか調べられます。"
                }
              ],
              [
                {
                  "en": "For instance, learners could list questions that remain unanswered in an advertisement.",
                  "ja": "例えば、広告で答えが示されていない質問を一覧にできます。"
                }
              ]
            ]
          },
          {
            "section": "Conclusion",
            "base": {
              "en": "Critical evaluation can help students make informed environmental choices.",
              "ja": "批判的評価は情報に基づく環境面の選択を助けます。"
            },
            "notice": {
              "role": "summary",
              "position": "prefix",
              "options": [
                {
                  "en": "Therefore,",
                  "ja": "したがって、"
                },
                {
                  "en": "In conclusion,",
                  "ja": "結論として、"
                }
              ]
            },
            "expand": {
              "role": "recommendation",
              "position": "suffix",
              "options": [
                {
                  "en": "Schools should teach students to seek specific evidence rather than trust slogans.",
                  "ja": "学校は宣伝文句を信じるより具体的な根拠を探すことを教えるべきです。"
                }
              ]
            }
          }
        ]
      }
    ]
  }
]);

/* Label original missions for genre search, preserving all original IDs and content. */
(function(){const genres={'essay-a1-01':'健康・学校生活','essay-a2-01':'学校生活・通学','essay-b1-01':'教育・交通・技術','essay-b2-01':'情報・消費生活'};for(const m of window.CopeakWritingCycleArticles){if(genres[m.id])m.genre=genres[m.id];}})();
