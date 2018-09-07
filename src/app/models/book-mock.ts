import { Book } from './book';

export const bookListMock: Book[] = [
  {
    title: 'testBook',
    quotes: [
      {
        text: 'lalalala',
        date: new Date(),
        page: '1'
      },
      {
        text: 'laaaooolaaa',
        date: new Date(),
        page: '22'
      }
    ]
  },
  {
    title: 'testBook2',
    quotes: [
      {
        text: 'lalalala2',
        date: new Date(),
        page: '1'
      }
    ]
  }
];
